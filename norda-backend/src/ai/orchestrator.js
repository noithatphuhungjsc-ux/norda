// src/ai/orchestrator.js — Cầm trịch toàn bộ quy trình NORDA AI tạo sản phẩm
// 1. Claude sinh content + image prompts
// 2. Tạo folder uploads/products/<slug>/
// 3. Ghi meta.json
// 4. Insert MongoDB (status: 'draft')
// 5. Dispatch job sang Image Service
// 6. Khi callback success → update images + (auto-publish | giữ draft)
'use strict';

const fs   = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const slugify = require('slugify');
const mongoose = require('mongoose');

const { Product, Category } = require('../models');
const { generateProduct }   = require('./content-generator');
const { generateFromImages, classifyImageBatch } = require('./vision-generator');
const { dispatchImageJob }  = require('./image-client');
const { NORDA_BRAND }       = require('./norda-brand');
const logger = require('../utils/logger');

// DB sẵn sàng = kết nối thành công (readyState 1 = connected)
const dbReady = () => mongoose.connection.readyState === 1;

// Helpers tránh lỗi schema validation
const truncate = (s, max) => (typeof s === 'string' && s.length > max ? s.slice(0, max) : s);
const isValidObjectId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
const safeUserId = (v) => isValidObjectId(v) ? v : undefined;

const UPLOAD_ROOT  = path.resolve(process.cwd(), 'uploads', 'products');
const PUBLIC_BASE  = '/uploads/products';   // express.static serve

function backendBaseUrl() {
  return process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
}

function publicImageUrl(slug, filename) {
  return `${backendBaseUrl()}${PUBLIC_BASE}/${slug}/${filename}`;
}

async function ensureFolder(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function writeMeta(folder, meta) {
  await fs.writeFile(path.join(folder, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
}

async function readMeta(folder) {
  try {
    const raw = await fs.readFile(path.join(folder, 'meta.json'), 'utf8');
    return JSON.parse(raw);
  } catch (_) { return null; }
}

async function ensureUniqueSlug(baseSlug) {
  let slug = baseSlug;
  let n = 1;
  while (await Product.findOne({ slug }).lean()) {
    n += 1;
    slug = `${baseSlug}-${n}`;
  }
  return slug;
}

async function resolveCategoryId(categorySlug) {
  let cat = await Category.findOne({ slug: categorySlug }).lean();
  if (!cat) {
    // Fallback: lấy 1 category bất kỳ (DB phải có ít nhất 1)
    cat = await Category.findOne().lean();
    if (!cat) throw new Error('DB chưa có category nào — chạy seed trước');
    logger.warn(`Category slug "${categorySlug}" không tồn tại, dùng fallback "${cat.slug}"`);
  }
  return cat._id;
}

function buildSku(category) {
  const cat = (NORDA_BRAND.naming.categorySlugMap[category] ? category : 'BAN').toUpperCase();
  const year = new Date().getFullYear();
  const rand = crypto.randomInt(1000, 9999);
  return `NRD-${cat}-${year}-${rand}`;
}

/** Sinh SKU unique — tự động retry nếu trùng trong DB. */
async function buildUniqueSku(category) {
  if (!dbReady()) return buildSku(category);
  for (let i = 0; i < 10; i++) {
    const candidate = buildSku(category);
    const exists = await Product.findOne({ sku: candidate }).lean();
    if (!exists) return candidate;
  }
  // Fallback: thêm timestamp suffix
  return `${buildSku(category)}-${Date.now().toString(36).slice(-4)}`;
}

/**
 * MAIN ENTRY — Admin gọi: AI tạo + (tuỳ chọn) auto-publish
 * @param {{ idea: string, category?: string, autoPublish?: boolean, userId?: string }} opts
 */
async function nordaCreateProduct(opts) {
  const { idea, category, autoPublish = true, userId, apiKey, imageServiceUrl, imageServiceToken } = opts;
  const requestId = `req_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const DEMO_MODE = !dbReady();   // không có DB → demo data only

  // ─── 1. Claude sinh content ───
  logger.info(`[${requestId}] Claude generating content for: ${idea}`);
  const ai = await generateProduct({ idea, category, apiKey });

  // Slug tránh trùng (skip DB check in demo mode)
  const baseSlug = slugify(ai.slug || ai.name, { lower: true, locale: 'vi', strict: true });
  const slug     = DEMO_MODE ? `${baseSlug}-${Date.now().toString(36)}` : await ensureUniqueSlug(baseSlug);
  const sku      = await buildUniqueSku(ai.category);

  // ─── 2. Tạo folder ───
  const folder = path.join(UPLOAD_ROOT, slug);
  await ensureFolder(folder);

  // ─── 3. Ghi meta.json ───
  const meta = {
    requestId,
    slug,
    sku,
    name:        ai.name,
    brand:       ai.brand,
    category:    ai.category,
    categorySlug: ai.categorySlug,
    price:       ai.price,
    oldPrice:    ai.oldPrice ?? null,
    stock:       ai.stock ?? 10,
    description: ai.description,
    shortDesc:   ai.shortDesc,
    material:    ai.material,
    warranty:    ai.warranty || NORDA_BRAND.warrantyByCategory[ai.category],
    origin:      ai.origin,
    weight:      ai.weight,
    dimensions:  ai.dimensions,
    colors:      ai.colors || [],
    sizes:       ai.sizes  || ['Tiêu chuẩn'],
    tags:        ai.tags   || [],
    metaTitle:   ai.metaTitle,
    metaDesc:    ai.metaDesc,
    badge:       ai.badge ?? null,
    images:      [],   // sẽ điền sau callback
    main_image:  '01-main.jpg',
    ai: {
      content_by:    process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      content_at:    new Date().toISOString(),
      image_by:      null,
      image_at:      null,
      idea:          idea,
      claude_usage:  ai._claudeUsage,
      image_prompts: ai.imagePrompts,
    },
    status:        'image_pending',
    auto_publish:  autoPublish,
    published_at:  null,
  };
  await writeMeta(folder, meta);

  // ─── 4. Insert MongoDB ở trạng thái draft (skip nếu DEMO_MODE) ───
  let product = null;
  if (!DEMO_MODE) {
    const categoryId = await resolveCategoryId(ai.categorySlug || NORDA_BRAND.naming.categorySlugMap[ai.category]);
    const docData = {
      name:        truncate(ai.name, 200),
      slug,
      sku,
      shortDesc:   truncate(ai.shortDesc, 300),
      description: ai.description,
      brand:       ai.brand,
      category:    categoryId,
      price:       ai.price,
      oldPrice:    ai.oldPrice ?? null,
      badge:       ai.badge ?? null,
      status:      'draft',
      material:    ai.material || '',
      warranty:    meta.warranty,
      origin:      ai.origin || 'Việt Nam',
      weight:      typeof ai.weight === 'number' ? ai.weight : undefined,
      dimensions:  ai.dimensions || '',
      stock:       ai.stock ?? 10,
      metaTitle:   truncate(ai.metaTitle, 70),
      metaDesc:    truncate(ai.metaDesc, 170),
    };
    const sUserId = safeUserId(userId);
    if (sUserId) docData.createdBy = sUserId;
    product = new Product(docData);
    product.images = [];
    product.colors = Array.isArray(ai.colors) ? ai.colors : [];
    product.sizes  = Array.isArray(ai.sizes)  ? ai.sizes  : ['Tiêu chuẩn'];
    product.tags   = Array.isArray(ai.tags)   ? ai.tags   : [];
    await product.save({ validateBeforeSave: false });
  } else {
    // Trả product object dạng plain để admin hiển thị
    product = {
      _id:    `demo_${Date.now()}`,
      name:   ai.name, slug, sku, brand: ai.brand,
      shortDesc: ai.shortDesc, description: ai.description,
      price: ai.price, oldPrice: ai.oldPrice ?? null,
      badge: ai.badge ?? null, status: 'draft',
      colors: ai.colors || [], sizes: ai.sizes || ['Tiêu chuẩn'],
      material: ai.material, warranty: meta.warranty,
      origin: ai.origin, weight: ai.weight, dimensions: ai.dimensions,
      stock: ai.stock ?? 10, tags: ai.tags || [],
      images: [],
      _demo: true,
    };
  }

  // ─── 5. Dispatch image job (không block) ───
  const dispatchResult = await dispatchImageJob({
    requestId,
    slug,
    outputDir: folder,
    shots:     meta.ai.image_prompts,
    serviceUrl:   imageServiceUrl,
    serviceToken: imageServiceToken,
  });

  if (!dispatchResult.ok) {
    meta.status = 'image_dispatch_failed';
    meta.ai.dispatch_error = dispatchResult.body;
    await writeMeta(folder, meta);
  }

  return {
    requestId,
    slug,
    sku,
    productId: product._id,
    folder,
    folderPublicPath: `${PUBLIC_BASE}/${slug}`,
    metaPath: path.join(folder, 'meta.json'),
    status:   meta.status,
    autoPublish,
    imageDispatch: dispatchResult,
    product,
    demoMode: DEMO_MODE,
  };
}

/**
 * Image service gọi về khi xong (hoặc thất bại).
 * Body theo CONTRACT.md.
 */
async function handleImageCallback(body) {
  const { request_id, slug, status, files = [], errors = [] } = body || {};
  if (!slug) throw new Error('Callback thiếu slug');

  const folder = path.join(UPLOAD_ROOT, slug);
  const meta   = await readMeta(folder);
  if (!meta) throw new Error(`Không tìm thấy meta.json cho slug ${slug}`);
  if (request_id && meta.requestId && request_id !== meta.requestId) {
    logger.warn(`Callback request_id mismatch: got ${request_id}, expected ${meta.requestId}`);
  }

  // Verify file thật sự tồn tại
  const verified = [];
  for (const f of files) {
    try {
      await fs.access(path.join(folder, f));
      verified.push(f);
    } catch (_) {
      errors.push({ filename: f, error: 'file not found on disk after callback' });
    }
  }

  // Cập nhật meta.json
  meta.images        = verified;
  meta.ai.image_at   = new Date().toISOString();
  meta.ai.image_by   = body.engine || meta.ai.image_by || 'external';
  meta.ai.image_errors = errors;

  const product = await Product.findOne({ slug });
  if (!product) throw new Error(`Product slug ${slug} không tồn tại trong DB`);

  if (status === 'success' || (status === 'partial' && verified.length > 0)) {
    // Build images array cho DB
    product.images = verified.map((filename, i) => ({
      url:    publicImageUrl(slug, filename),
      isMain: filename === (meta.main_image || '01-main.jpg') || i === 0,
      alt:    meta.name,
    }));

    if (meta.auto_publish) {
      product.status   = 'active';
      meta.status      = 'published';
      meta.published_at = new Date().toISOString();
    } else {
      product.status   = 'draft';
      meta.status      = 'awaiting_review';
    }
    await product.save();
  } else {
    // status: 'failed'
    meta.status = 'image_failed';
  }

  await writeMeta(folder, meta);

  return {
    slug,
    status:        meta.status,
    productStatus: product.status,
    images:        product.images,
  };
}

/**
 * Admin duyệt thủ công sản phẩm đang ở 'awaiting_review' hoặc 'draft'.
 */
async function approveProduct(slug) {
  const folder = path.join(UPLOAD_ROOT, slug);
  const product = await Product.findOne({ slug });
  if (!product) throw new Error(`Product ${slug} không tồn tại`);
  if (!product.images?.length) throw new Error('Sản phẩm chưa có ảnh, không thể duyệt');

  product.status = 'active';
  await product.save();

  const meta = await readMeta(folder);
  if (meta) {
    meta.status = 'published';
    meta.published_at = new Date().toISOString();
    await writeMeta(folder, meta);
  }
  return { slug, status: 'active', images: product.images };
}

/**
 * VISION FLOW — Admin upload ảnh thật, Claude Vision sinh content + lưu folder.
 * @param {{ images:Array<{data:Buffer,mediaType:string,originalName:string}>, hint?:string, category?:string, autoPublish?:boolean, apiKey?:string, userId?:string }} opts
 */
async function nordaCreateFromImages(opts) {
  const { images, hint = '', category, autoPublish = true, apiKey, openaiApiKey, engine, userId } = opts;
  const requestId = `vis_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const DEMO_MODE = !dbReady();   // không có DB → demo data only

  if (!images?.length) throw new Error('Cần ít nhất 1 ảnh');

  // ─── 1. Vision sinh content ───
  logger.info(`[${requestId}] Vision (${engine || 'default'}) analyzing ${images.length} image(s)`);
  const ai = await generateFromImages({ images, hint, category, apiKey, openaiApiKey, engine });

  const baseSlug = slugify(ai.slug || ai.name, { lower: true, locale: 'vi', strict: true });
  const slug     = DEMO_MODE ? `${baseSlug}-${Date.now().toString(36)}` : await ensureUniqueSlug(baseSlug);
  const sku      = await buildUniqueSku(ai.category);

  // ─── 2. Tạo folder + lưu ảnh thật ───
  const folder = path.join(UPLOAD_ROOT, slug);
  await ensureFolder(folder);

  const savedImages = [];
  for (let i = 0; i < images.length; i++) {
    const ext = (images[i].mediaType?.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
    const filename = `${String(i + 1).padStart(2, '0')}-${i === 0 ? 'main' : i === 1 ? 'side' : i === 2 ? 'detail' : 'context'}.${ext}`;
    await fs.writeFile(path.join(folder, filename), images[i].data);
    savedImages.push(filename);
  }

  // ─── 3. Ghi meta.json ───
  const meta = {
    requestId,
    slug, sku,
    name:        ai.name,
    brand:       ai.brand,
    category:    ai.category,
    categorySlug: ai.categorySlug,
    price:       ai.price,
    oldPrice:    ai.oldPrice ?? null,
    stock:       ai.stock ?? 10,
    description: ai.description,
    shortDesc:   ai.shortDesc,
    material:    ai.material,
    warranty:    ai.warranty || NORDA_BRAND.warrantyByCategory[ai.category],
    origin:      ai.origin,
    weight:      ai.weight,
    dimensions:  ai.dimensions,
    colors:      ai.colors || [],
    sizes:       ai.sizes  || ['Tiêu chuẩn'],
    tags:        ai.tags   || [],
    metaTitle:   ai.metaTitle,
    metaDesc:    ai.metaDesc,
    badge:       ai.badge ?? null,
    images:      savedImages,
    main_image:  savedImages[0],
    ai: {
      mode:                 'vision',
      content_by:           process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      content_at:           new Date().toISOString(),
      hint,
      vision_observations:  ai.vision_observations,
      claude_usage:         ai._claudeUsage,
    },
    status:        autoPublish ? 'published' : 'awaiting_review',
    auto_publish:  autoPublish,
    published_at:  autoPublish ? new Date().toISOString() : null,
  };
  await writeMeta(folder, meta);

  // ─── 4. DB ───
  let product = null;
  if (!DEMO_MODE) {
    const categoryId = await resolveCategoryId(ai.categorySlug || NORDA_BRAND.naming.categorySlugMap[ai.category]);
    const docData = {
      name: truncate(ai.name, 200), slug, sku,
      shortDesc: truncate(ai.shortDesc, 300),
      description: ai.description,
      brand: ai.brand, category: categoryId,
      price: ai.price, oldPrice: ai.oldPrice ?? null,
      badge: ai.badge ?? null,
      status: autoPublish ? 'active' : 'draft',
      material: ai.material || '', warranty: meta.warranty,
      origin: ai.origin || 'Việt Nam',
      weight: typeof ai.weight === 'number' ? ai.weight : undefined,
      dimensions: ai.dimensions || '',
      stock: ai.stock ?? 10,
      metaTitle: truncate(ai.metaTitle, 70),
      metaDesc:  truncate(ai.metaDesc, 170),
    };
    const sUserId = safeUserId(userId);
    if (sUserId) docData.createdBy = sUserId;
    product = new Product(docData);
    product.images = savedImages.map((filename, i) => ({
      url: publicImageUrl(slug, filename), isMain: i === 0, alt: ai.name,
    }));
    product.colors = Array.isArray(ai.colors) ? ai.colors : [];
    product.sizes  = Array.isArray(ai.sizes)  ? ai.sizes  : ['Tiêu chuẩn'];
    product.tags   = Array.isArray(ai.tags)   ? ai.tags   : [];
    await product.save({ validateBeforeSave: false });
  } else {
    product = {
      _id: `demo_${Date.now()}`,
      name: ai.name, slug, sku, brand: ai.brand,
      shortDesc: ai.shortDesc, description: ai.description,
      categorySlug: ai.categorySlug, category: ai.category,
      price: ai.price, oldPrice: ai.oldPrice ?? null,
      badge: ai.badge ?? null,
      status: autoPublish ? 'active' : 'draft',
      colors: ai.colors || [], sizes: ai.sizes || ['Tiêu chuẩn'],
      material: ai.material, warranty: meta.warranty,
      origin: ai.origin, weight: ai.weight, dimensions: ai.dimensions,
      stock: ai.stock ?? 10, tags: ai.tags || [],
      images: savedImages.map((filename, i) => ({
        url:    publicImageUrl(slug, filename),
        isMain: i === 0, alt: ai.name,
      })),
      _demo: true,
    };
  }

  return {
    requestId,
    slug, sku,
    productId:        product._id,
    folder,
    folderPublicPath: `${PUBLIC_BASE}/${slug}`,
    metaPath:         path.join(folder, 'meta.json'),
    status:           meta.status,
    autoPublish,
    product,
    visionObservations: ai.vision_observations,
    demoMode: DEMO_MODE,
  };
}

/**
 * Sync tất cả folder uploads/products/* vào MongoDB.
 * Tự bỏ qua folder không có meta.json hoặc đã có trong DB (theo slug).
 * Gọi tự động khi backend khởi động sau connect DB.
 */
async function syncFoldersToDB() {
  if (!dbReady()) return { synced: 0, skipped: 0, errors: [], reason: 'db_not_ready' };

  let synced = 0, skipped = 0;
  const errors = [];

  let folders = [];
  try {
    folders = await fs.readdir(UPLOAD_ROOT, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return { synced: 0, skipped: 0, errors: [], reason: 'no_folder' };
    throw err;
  }

  for (const d of folders) {
    if (!d.isDirectory()) continue;
    const slug = d.name;
    const folder = path.join(UPLOAD_ROOT, slug);

    let meta;
    try {
      meta = JSON.parse(await fs.readFile(path.join(folder, 'meta.json'), 'utf8'));
    } catch (_) { continue; }   // skip nếu không có meta.json

    // Đã có trong DB?
    const exists = await Product.findOne({ slug }).lean();
    if (exists) { skipped++; continue; }

    try {
      const categoryId = await resolveCategoryId(meta.categorySlug || NORDA_BRAND.naming.categorySlugMap[meta.category]);
      const files = (await fs.readdir(folder)).filter(f => /\.(jpe?g|png|webp)$/i.test(f));
      const imageList = files.length ? files : (meta.images || []);

      // Tránh lỗi Mongoose schema timing — dùng new + save thay vì create
      const doc = new Product({
        name:        truncate(meta.name, 200),
        slug:        meta.slug || slug,
        sku:         meta.sku,
        shortDesc:   truncate(meta.shortDesc, 300),
        description: meta.description,
        brand:       meta.brand,
        category:    categoryId,
        price:    meta.price,
        oldPrice: meta.oldPrice ?? null,
        badge:    meta.badge ?? null,
        status:   meta.status === 'published' ? 'active' : 'draft',
        material: meta.material || '',
        warranty: meta.warranty || NORDA_BRAND.warrantyByCategory[meta.category] || '2 năm',
        origin:   meta.origin   || 'Việt Nam',
        weight:   typeof meta.weight === 'number' ? meta.weight : undefined,
        dimensions: meta.dimensions || '',
        stock:    typeof meta.stock === 'number' ? meta.stock : 10,
        metaTitle: truncate(meta.metaTitle || '', 70),
        metaDesc:  truncate(meta.metaDesc  || '', 170),
      });
      // Set arrays sau khi instantiate (workaround cho lỗi indexedPaths)
      doc.images = imageList.map((filename, i) => ({
        url:    publicImageUrl(slug, filename),
        isMain: filename === (meta.main_image || imageList[0]) || i === 0,
        alt:    meta.name,
      }));
      doc.colors = Array.isArray(meta.colors) ? meta.colors : [];
      doc.sizes  = Array.isArray(meta.sizes)  ? meta.sizes  : ['Tiêu chuẩn'];
      doc.tags   = Array.isArray(meta.tags)   ? meta.tags   : [];
      await doc.save({ validateBeforeSave: false });
      synced++;
      logger.info(`[sync] Imported "${meta.name}" (${slug})`);
    } catch (err) {
      errors.push({ slug, error: err.message });
      logger.warn(`[sync] Failed to import ${slug}: ${err.message}`);
    }
  }

  if (synced || errors.length) {
    logger.info(`[sync] Done — synced=${synced}, skipped=${skipped}, errors=${errors.length}`);
  }
  return { synced, skipped, errors };
}

/**
 * Xử lý folder chỉ có ảnh (drop tay) — Vision sinh meta.json + lưu DB.
 * Folder phải có ≥1 ảnh, không có meta.json (chưa xử lý).
 *
 * @param {string} folderPath  - đường dẫn folder
 * @param {object} [opts]
 * @param {boolean} [opts.autoPublish=true]
 * @returns {Promise<object>} kết quả
 */
async function processImagesOnlyFolder(folderPath, opts = {}) {
  const { autoPublish = true } = opts;
  const folderSlug = path.basename(folderPath);

  // 1. Đọc ảnh trong folder
  const files = await fs.readdir(folderPath);
  const imageFiles = files.filter(f => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('.'));
  if (imageFiles.length === 0) throw new Error('Folder không có ảnh');

  // Đã có meta.json → không xử lý nữa (do syncFoldersToDB hoặc Vision flow chính lo)
  try {
    await fs.access(path.join(folderPath, 'meta.json'));
    logger.info(`[watcher] ${folderSlug} đã có meta.json — skip`);
    return { skipped: true, reason: 'meta_exists' };
  } catch (_) { /* không có meta → tiếp tục */ }

  logger.info(`[watcher] Processing ${folderSlug} với ${imageFiles.length} ảnh...`);

  // 2. Đọc ảnh → buffer
  const images = [];
  for (const f of imageFiles.slice(0, 4)) {     // tối đa 4
    const buf = await fs.readFile(path.join(folderPath, f));
    const ext = f.split('.').pop().toLowerCase();
    const mediaType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    images.push({ data: buf, mediaType, originalName: f });
  }

  // 3. Vision sinh content (hint = tên folder, dùng làm gợi ý)
  const hintFromFolderName = folderSlug.replace(/[-_]/g, ' ').replace(/\d+/g, '').trim();
  const ai = await generateFromImages({
    images,
    hint: hintFromFolderName || undefined,
  });

  // 4. Slug: ưu tiên giữ tên folder hiện tại nếu hợp lệ, ngược lại dùng AI slug
  const slugIsClean = /^[a-z0-9-]+$/.test(folderSlug) && folderSlug.length > 5;
  const finalSlug = slugIsClean ? folderSlug : (await ensureUniqueSlug(slugify(ai.slug || ai.name, { lower: true, locale: 'vi', strict: true })));
  const finalFolder = slugIsClean ? folderPath : path.join(UPLOAD_ROOT, finalSlug);

  // Nếu cần đổi tên folder
  if (finalFolder !== folderPath) {
    await fs.rename(folderPath, finalFolder);
    logger.info(`[watcher] Renamed folder: ${folderSlug} → ${finalSlug}`);
  }

  // 5. Đổi tên file ảnh theo chuẩn 01-main, 02-side...
  const angleNames = ['01-main', '02-side', '03-detail', '04-context'];
  const renamedImages = [];
  for (let i = 0; i < imageFiles.length && i < 4; i++) {
    const oldName = imageFiles[i];
    const ext = oldName.split('.').pop().toLowerCase();
    const newName = `${angleNames[i]}.${ext === 'jpeg' ? 'jpg' : ext}`;
    if (oldName !== newName) {
      try {
        await fs.rename(path.join(finalFolder, oldName), path.join(finalFolder, newName));
      } catch (_) {}
    }
    renamedImages.push(newName);
  }

  // 6. Ghi meta.json
  const sku = await buildUniqueSku(ai.category);
  const meta = {
    requestId: `watch_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    slug: finalSlug, sku,
    name: ai.name, brand: ai.brand,
    category: ai.category, categorySlug: ai.categorySlug,
    price: ai.price, oldPrice: ai.oldPrice ?? null,
    stock: ai.stock ?? 10,
    description: ai.description, shortDesc: ai.shortDesc,
    material: ai.material,
    warranty: ai.warranty || NORDA_BRAND.warrantyByCategory[ai.category],
    origin: ai.origin, weight: ai.weight, dimensions: ai.dimensions,
    colors: ai.colors || [], sizes: ai.sizes || ['Tiêu chuẩn'],
    tags: ai.tags || [], metaTitle: ai.metaTitle, metaDesc: ai.metaDesc,
    badge: ai.badge ?? null,
    images: renamedImages, main_image: renamedImages[0],
    ai: {
      mode: 'watcher_vision',
      content_by: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      content_at: new Date().toISOString(),
      hint: hintFromFolderName,
      vision_observations: ai.vision_observations,
      claude_usage: ai._claudeUsage,
      original_files: imageFiles,
    },
    status: autoPublish ? 'published' : 'awaiting_review',
    auto_publish: autoPublish,
    published_at: autoPublish ? new Date().toISOString() : null,
  };
  await writeMeta(finalFolder, meta);

  // 7. Lưu DB nếu connect
  let productId = null;
  if (dbReady()) {
    try {
      const categoryId = await resolveCategoryId(ai.categorySlug || NORDA_BRAND.naming.categorySlugMap[ai.category]);
      const doc = new Product({
        name: truncate(ai.name, 200), slug: finalSlug, sku,
        shortDesc: truncate(ai.shortDesc, 300),
        description: ai.description,
        brand: ai.brand, category: categoryId,
        price: ai.price, oldPrice: ai.oldPrice ?? null,
        badge: ai.badge ?? null,
        status: autoPublish ? 'active' : 'draft',
        material: ai.material || '', warranty: meta.warranty,
        origin: ai.origin || 'Việt Nam',
        weight: typeof ai.weight === 'number' ? ai.weight : undefined,
        dimensions: ai.dimensions || '',
        stock: ai.stock ?? 10,
        metaTitle: truncate(ai.metaTitle || '', 70),
        metaDesc:  truncate(ai.metaDesc  || '', 170),
      });
      doc.images = renamedImages.map((filename, i) => ({
        url: publicImageUrl(finalSlug, filename),
        isMain: i === 0,
        alt: ai.name,
      }));
      doc.colors = Array.isArray(ai.colors) ? ai.colors : [];
      doc.sizes  = Array.isArray(ai.sizes)  ? ai.sizes  : ['Tiêu chuẩn'];
      doc.tags   = Array.isArray(ai.tags)   ? ai.tags   : [];
      await doc.save({ validateBeforeSave: false });
      productId = doc._id;
      logger.info(`[watcher] ✓ Saved to MongoDB: ${ai.name}`);
    } catch (err) {
      logger.warn(`[watcher] DB save failed (giữ folder): ${err.message}`);
    }
  }

  return {
    slug: finalSlug, sku, productId,
    folder: finalFolder,
    name: ai.name, price: ai.price,
    images: renamedImages,
    visionObservations: ai.vision_observations,
  };
}

/**
 * INBOX FLOW — Xử lý hàng loạt ảnh hỗn hợp trong uploads/inbox/.
 * 1. Đọc tất cả ảnh trong inbox
 * 2. Claude Vision phân nhóm theo sản phẩm
 * 3. Mỗi nhóm → tạo folder uploads/products/<slug>/, di chuyển ảnh vào
 * 4. Ghi meta.json + lưu DB
 * 5. Inbox được dọn sạch
 *
 * @param {string} inboxPath
 * @param {object} [opts]
 * @returns {Promise<{ created:Array, errors:Array }>}
 */
async function processInbox(inboxPath, opts = {}) {
  const { autoPublish = true, apiKey, openaiApiKey, engine } = opts;
  const created = [];
  const errors  = [];

  // 1. Đọc ảnh trong inbox
  const allFiles = await fs.readdir(inboxPath);
  const imageFiles = allFiles.filter(f => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('.'));
  if (imageFiles.length === 0) return { created, errors, reason: 'empty' };

  logger.info(`[inbox] Bắt đầu phân loại ${imageFiles.length} ảnh...`);

  // 2. Đọc buffer
  const images = [];
  for (const f of imageFiles.slice(0, 20)) {     // Claude giới hạn 20 ảnh/call
    const buf = await fs.readFile(path.join(inboxPath, f));
    const ext = f.split('.').pop().toLowerCase();
    const mediaType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    images.push({ data: buf, mediaType, originalName: f });
  }

  // 3. Vision phân cluster
  const { clusters } = await classifyImageBatch({ images, apiKey, openaiApiKey, engine });
  logger.info(`[inbox] Vision (${engine || 'default'}) phân thành ${clusters.length} sản phẩm`);

  // 4. Mỗi cluster → folder + meta + DB
  for (const cluster of clusters) {
    const ai = cluster.product;
    try {
      const baseSlug = slugify(ai.slug || ai.name, { lower: true, locale: 'vi', strict: true });
      const slug     = dbReady() ? await ensureUniqueSlug(baseSlug) : `${baseSlug}-${Date.now().toString(36)}`;
      const sku      = await buildUniqueSku(ai.category);
      const folder   = path.join(UPLOAD_ROOT, slug);
      await ensureFolder(folder);

      // Đổi tên + di chuyển ảnh từ inbox → folder mới
      const angleNames = ['01-main', '02-side', '03-detail', '04-context'];
      const movedImages = [];
      for (let i = 0; i < cluster.imageNames.length && i < 4; i++) {
        const oldName = cluster.imageNames[i];
        const ext = oldName.split('.').pop().toLowerCase();
        const newName = `${angleNames[i]}.${ext === 'jpeg' ? 'jpg' : ext}`;
        try {
          await fs.rename(path.join(inboxPath, oldName), path.join(folder, newName));
          movedImages.push(newName);
        } catch (err) {
          logger.warn(`[inbox] Không di chuyển được ${oldName}: ${err.message}`);
        }
      }
      if (movedImages.length === 0) {
        errors.push({ slug, error: 'không có ảnh nào di chuyển được' });
        continue;
      }

      // Meta.json
      const meta = {
        requestId: `inbox_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        slug, sku,
        name: ai.name, brand: ai.brand,
        category: ai.category, categorySlug: ai.categorySlug,
        price: ai.price, oldPrice: ai.oldPrice ?? null,
        stock: ai.stock ?? 10,
        description: ai.description, shortDesc: ai.shortDesc,
        material: ai.material,
        warranty: ai.warranty || NORDA_BRAND.warrantyByCategory[ai.category],
        origin: ai.origin, weight: ai.weight, dimensions: ai.dimensions,
        colors: ai.colors || [], sizes: ai.sizes || ['Tiêu chuẩn'],
        tags: ai.tags || [], metaTitle: ai.metaTitle, metaDesc: ai.metaDesc,
        badge: ai.badge ?? null,
        images: movedImages, main_image: movedImages[0],
        ai: {
          mode: 'inbox_batch',
          content_by: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
          content_at: new Date().toISOString(),
          vision_observations: ai.vision_observations,
          original_files: cluster.imageNames,
        },
        status: autoPublish ? 'published' : 'awaiting_review',
        auto_publish: autoPublish,
        published_at: autoPublish ? new Date().toISOString() : null,
      };
      await writeMeta(folder, meta);

      // DB
      let productId = null;
      if (dbReady()) {
        const categoryId = await resolveCategoryId(ai.categorySlug || NORDA_BRAND.naming.categorySlugMap[ai.category]);
        const doc = new Product({
          name: truncate(ai.name, 200), slug, sku,
          shortDesc: truncate(ai.shortDesc, 300),
          description: ai.description,
          brand: ai.brand, category: categoryId,
          price: ai.price, oldPrice: ai.oldPrice ?? null,
          badge: ai.badge ?? null,
          status: autoPublish ? 'active' : 'draft',
          material: ai.material || '', warranty: meta.warranty,
          origin: ai.origin || 'Việt Nam',
          weight: typeof ai.weight === 'number' ? ai.weight : undefined,
          dimensions: ai.dimensions || '',
          stock: ai.stock ?? 10,
          metaTitle: truncate(ai.metaTitle || '', 70),
          metaDesc:  truncate(ai.metaDesc  || '', 170),
        });
        doc.images = movedImages.map((filename, i) => ({
          url: publicImageUrl(slug, filename), isMain: i === 0, alt: ai.name,
        }));
        doc.colors = Array.isArray(ai.colors) ? ai.colors : [];
        doc.sizes  = Array.isArray(ai.sizes)  ? ai.sizes  : ['Tiêu chuẩn'];
        doc.tags   = Array.isArray(ai.tags)   ? ai.tags   : [];
        await doc.save({ validateBeforeSave: false });
        productId = doc._id;
      }

      created.push({ slug, sku, name: ai.name, productId, folder, images: movedImages });
      logger.info(`[inbox] ✓ Tạo "${ai.name}" (${slug}) — ${movedImages.length} ảnh`);
    } catch (err) {
      errors.push({ name: ai?.name, error: err.message });
      logger.warn(`[inbox] Lỗi cluster: ${err.message}`);
    }
  }

  return { created, errors };
}

/**
 * Append 1 ảnh vào sản phẩm đã tồn tại (folder có meta.json).
 * Watcher dùng khi user kéo ảnh thêm vào folder cũ.
 *
 * @param {string} folderPath
 * @param {string} newImageName  - tên file vừa thêm
 */
async function appendImageToProduct(folderPath, newImageName) {
  const slug = path.basename(folderPath);
  const meta = await readMeta(folderPath);
  if (!meta) throw new Error('Folder chưa có meta.json — không phải sản phẩm');

  // Đếm ảnh hiện có để chọn slot tiếp theo
  const angleNames = ['01-main', '02-side', '03-detail', '04-context'];
  const existingImages = (meta.images || []).filter(f => f !== newImageName);
  const slotIdx = Math.min(existingImages.length, angleNames.length - 1);
  const ext = newImageName.split('.').pop().toLowerCase();
  const targetName = `${angleNames[slotIdx]}.${ext === 'jpeg' ? 'jpg' : ext}`;

  if (newImageName !== targetName) {
    try {
      await fs.rename(path.join(folderPath, newImageName), path.join(folderPath, targetName));
    } catch (_) { /* file có thể đã được rename */ }
  }

  // Cập nhật meta.json
  meta.images = [...existingImages, targetName];
  await writeMeta(folderPath, meta);

  // Cập nhật DB
  if (dbReady()) {
    const product = await Product.findOne({ slug });
    if (product) {
      product.images = meta.images.map((filename, i) => ({
        url: publicImageUrl(slug, filename),
        isMain: i === 0,
        alt: meta.name,
      }));
      await product.save({ validateBeforeSave: false });
    }
  }

  logger.info(`[append] Thêm ${targetName} vào "${meta.name}" (${slug}) — tổng ${meta.images.length} ảnh`);
  return { slug, addedAs: targetName, totalImages: meta.images.length };
}

module.exports = {
  nordaCreateProduct,
  nordaCreateFromImages,
  handleImageCallback,
  approveProduct,
  syncFoldersToDB,
  processImagesOnlyFolder,
  processInbox,
  appendImageToProduct,
  // helpers exported for tests
  _internals: { ensureUniqueSlug, publicImageUrl, UPLOAD_ROOT },
};
