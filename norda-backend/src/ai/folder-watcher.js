// src/ai/folder-watcher.js — Watch 2 chỗ:
// 1. uploads/inbox/   — drop ảnh hỗn hợp → AI tự phân loại + tạo folder + sản phẩm
// 2. uploads/products/<slug>/  — folder đã có meta.json → append ảnh mới vào SP
'use strict';

const path = require('path');
const fs   = require('fs/promises');
const chokidar = require('chokidar');
const logger = require('../utils/logger');

const UPLOAD_ROOT  = path.resolve(process.cwd(), 'uploads', 'products');
const INBOX_PATH   = path.resolve(process.cwd(), 'uploads', 'inbox');
const DEBOUNCE_MS  = 5000;
const STABLE_POLL_MS = 1500;

const inboxTimer  = { current: null };
const folderTimers = new Map();
const processing  = new Set();

// ────── INBOX ──────
async function tryProcessInbox() {
  if (processing.has('__inbox__')) return;
  try {
    const files = await fs.readdir(INBOX_PATH);
    const imgs = files.filter(f => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('.'));
    if (imgs.length === 0) return;

    processing.add('__inbox__');
    logger.info(`[inbox-watcher] Phát hiện ${imgs.length} ảnh trong inbox → bắt đầu phân loại`);
    const orchestrator = require('./orchestrator');
    const result = await orchestrator.processInbox(INBOX_PATH, { autoPublish: true });
    if (result.created?.length) {
      logger.info(`[inbox-watcher] ✓ Đã tạo ${result.created.length} sản phẩm: ${result.created.map(c => c.name).join(', ')}`);
    }
    if (result.errors?.length) {
      logger.warn(`[inbox-watcher] ⚠️ ${result.errors.length} lỗi`);
    }
  } catch (err) {
    logger.error(`[inbox-watcher] ${err.message}`);
  } finally {
    processing.delete('__inbox__');
  }
}

function scheduleInbox() {
  if (inboxTimer.current) clearTimeout(inboxTimer.current);
  inboxTimer.current = setTimeout(() => {
    inboxTimer.current = null;
    tryProcessInbox();
  }, DEBOUNCE_MS);
}

// ────── PRODUCT FOLDER (cấp 1 dưới uploads/products/) ──────
async function tryProcessProductFolder(folderPath) {
  const slug = path.basename(folderPath);
  if (processing.has(slug)) return;

  processing.add(slug);
  try {
    let meta = null;
    try {
      meta = JSON.parse(await fs.readFile(path.join(folderPath, 'meta.json'), 'utf8'));
    } catch (_) {}

    const files = await fs.readdir(folderPath);
    const allImgs = files.filter(f => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('.'));
    if (allImgs.length === 0) return;

    const orchestrator = require('./orchestrator');

    if (!meta) {
      // Folder mới có ảnh nhưng chưa có meta → Vision tạo SP (giữ tên folder làm hint)
      logger.info(`[folder-watcher] "${slug}" có ảnh, chưa có meta.json → kích hoạt Vision`);
      await orchestrator.processImagesOnlyFolder(folderPath, { autoPublish: true });
      return;
    }

    // Đã có meta — kiểm tra có ảnh mới chưa được ghi vào meta không
    const knownImages = new Set(meta.images || []);
    const knownOriginals = new Set((meta.ai?.original_files) || []);
    const newImages = allImgs.filter(f => !knownImages.has(f) && !knownOriginals.has(f));

    if (newImages.length === 0) return;   // không có gì mới

    logger.info(`[folder-watcher] "${slug}" có ${newImages.length} ảnh mới → append`);
    for (const img of newImages) {
      try {
        await orchestrator.appendImageToProduct(folderPath, img);
      } catch (err) {
        logger.warn(`[folder-watcher] append ${img} thất bại: ${err.message}`);
      }
    }
  } catch (err) {
    logger.error(`[folder-watcher] ${slug}: ${err.message}`);
  } finally {
    processing.delete(slug);
  }
}

function scheduleProductFolder(folderPath) {
  const slug = path.basename(folderPath);
  if (folderTimers.has(slug)) clearTimeout(folderTimers.get(slug));
  folderTimers.set(slug, setTimeout(() => {
    folderTimers.delete(slug);
    tryProcessProductFolder(folderPath);
  }, DEBOUNCE_MS));
}

// ────── START ──────
function start() {
  if (process.env.WATCHER_ENABLED === 'false') {
    logger.info('[watcher] Đã tắt qua WATCHER_ENABLED=false');
    return null;
  }

  // Đảm bảo 2 folder gốc
  fs.mkdir(UPLOAD_ROOT, { recursive: true }).catch(() => {});
  fs.mkdir(INBOX_PATH,  { recursive: true }).catch(() => {});

  // ── Watcher 1: INBOX ──
  const inboxWatcher = chokidar.watch(INBOX_PATH, {
    persistent: true,
    ignoreInitial: false,
    depth: 0,
    awaitWriteFinish: { stabilityThreshold: STABLE_POLL_MS, pollInterval: 200 },
  });
  inboxWatcher
    .on('add', filePath => {
      if (!/\.(jpe?g|png|webp)$/i.test(filePath)) return;
      scheduleInbox();
    })
    .on('ready', () => logger.info(`[inbox-watcher] Theo dõi: ${INBOX_PATH}`));

  // ── Watcher 2: PRODUCT FOLDERS ──
  const productWatcher = chokidar.watch(UPLOAD_ROOT, {
    persistent: true,
    ignoreInitial: false,
    depth: 2,
    awaitWriteFinish: { stabilityThreshold: STABLE_POLL_MS, pollInterval: 200 },
    ignored: [/\\meta\.json$/, /\/meta\.json$/, /\.tmp$/],
  });
  productWatcher
    .on('add', filePath => {
      if (!/\.(jpe?g|png|webp)$/i.test(filePath)) return;
      const folder = path.dirname(filePath);
      if (path.dirname(folder) !== UPLOAD_ROOT) return;
      scheduleProductFolder(folder);
    })
    .on('addDir', dirPath => {
      if (path.dirname(dirPath) !== UPLOAD_ROOT) return;
      if (dirPath === UPLOAD_ROOT) return;
      scheduleProductFolder(dirPath);
    })
    .on('ready', () => logger.info(`[folder-watcher] Theo dõi: ${UPLOAD_ROOT}`));

  return { inboxWatcher, productWatcher };
}

module.exports = { start, UPLOAD_ROOT, INBOX_PATH };
