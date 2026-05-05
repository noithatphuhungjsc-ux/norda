// src/ai/norda-brand.js — NORDA Brand Constitution
// Bản hiến pháp thương hiệu, được inject vào MỌI prompt AI.
// Sửa file này = thay đổi tone/tiêu chuẩn toàn hệ thống.
// Per-category config được load từ config/brand-categories.json (admin có thể edit).
'use strict';

const fs = require('fs');
const path = require('path');

const CATEGORY_CONFIG_PATH = path.resolve(process.cwd(), 'config', 'brand-categories.json');

let _categoryConfigCache = null;
let _categoryConfigMtime = 0;

/** Đọc category config từ JSON, cache + auto-reload khi file thay đổi. */
function getCategoryConfig() {
  try {
    const stat = fs.statSync(CATEGORY_CONFIG_PATH);
    if (!_categoryConfigCache || stat.mtimeMs !== _categoryConfigMtime) {
      _categoryConfigCache = JSON.parse(fs.readFileSync(CATEGORY_CONFIG_PATH, 'utf8'));
      _categoryConfigMtime = stat.mtimeMs;
    }
    return _categoryConfigCache;
  } catch (err) {
    return {};
  }
}

/** Cập nhật config 1 category, ghi file → AI dùng version mới ngay (không restart). */
function updateCategoryConfig(category, partial) {
  const cur = getCategoryConfig() || {};
  if (!cur[category]) throw new Error(`Category "${category}" không tồn tại`);
  cur[category] = { ...cur[category], ...partial };
  if (cur._meta) cur._meta.updated_at = new Date().toISOString();
  fs.writeFileSync(CATEGORY_CONFIG_PATH, JSON.stringify(cur, null, 2), 'utf8');
  _categoryConfigCache = cur;
  _categoryConfigMtime = fs.statSync(CATEGORY_CONFIG_PATH).mtimeMs;
  return cur[category];
}

const NORDA_BRAND = {
  identity: {
    name:     'NORDA',
    tagline:  'Nội thất văn phòng đẳng cấp Bắc Âu',
    founded:  2009,
    location: 'Hải Phòng, Việt Nam',
    cert:     'ISO 9001:2015',
    hotline:  '1800 6868',
  },

  voice: {
    tone:      'Sang trọng, tinh tế, kỹ thuật chính xác',
    persona:   'Chuyên gia thiết kế Scandinavian 15 năm kinh nghiệm',
    forbidden: ['rẻ', 'bình dân', 'giá tốt', 'khuyến mãi sốc', 'cực rẻ'],
    preferred: ['đẳng cấp', 'tinh xảo', 'công thái học', 'bền vững', 'thủ công'],
  },

  naming: {
    slugRule:    'lowercase, không dấu, gạch nối, ≤60 ký tự',
    skuPattern:  'NRD-{CAT}-{YYYY}-{NNNN}',  // VD: NRD-BAN-2026-0042
    nameMaxLen:  70,
    nameFormula: '(thương hiệu sub) (loại sản phẩm) (đặc điểm chính) (kích thước)',
    brandLines:  [
      'NORDA Executive', 'NORDA Ergonomics', 'NORDA Meeting',
      'NORDA Lounge',    'NORDA Storage',    'NORDA Active',
      'NORDA Luxury',    'NORDA Workspace',
    ],
    categorySlugMap: {
      ban:  'ban-lam-viec',
      ghe:  'ghe-van-phong',
      sofa: 'sofa-tiep-khach',
      tu:   'tu-ke',
    },
  },

  // Quy chuẩn ảnh — image generator service phải tuân thủ
  visual: {
    style:        'Scandinavian minimalist, natural soft lighting, neutral backdrop',
    palette:      ['warm walnut #6B4F35', 'sage green #4D6358', 'midnight black #1C1C1A', 'off-white #F5F0E8', 'gold accent #C4973F'],
    forbidden:    ['cluttered background', 'neon colors', 'cartoon style', 'watermark', 'text overlay', 'human faces'],
    aspectRatio:  '1:1',
    resolution:   '1024x1024',
    // 4 góc chụp chuẩn cho mọi sản phẩm
    shots: [
      { filename: '01-main.jpg',    angle: '3/4 front view, isolated on off-white seamless backdrop, studio lighting' },
      { filename: '02-side.jpg',    angle: 'pure side profile, same off-white backdrop, soft shadow underneath' },
      { filename: '03-detail.jpg',  angle: 'macro closeup of material texture and craftsmanship details' },
      { filename: '04-context.jpg', angle: 'product placed in a modern Scandinavian office, soft window daylight, lifestyle shot' },
    ],
  },

  pricing: {
    currency:           'VND',
    psychologicalEnd:   '00000',
    salePctRange:       [10, 30],

    // Khoảng giá thị trường THỰC TẾ Việt Nam 2025-2026 cho từng phân khúc
    // AI BẮT BUỘC dựa vào đây + đặc điểm nhìn thấy trong ảnh để định giá
    marketRanges: {
      ban: {
        'ban-nhan-vien':       { entry: [2_800_000,  5_500_000],  premium: [5_500_000,  9_000_000]  },  // bàn nhân viên 120-160cm
        'ban-giam-doc':        { entry: [15_000_000, 28_000_000], premium: [28_000_000, 65_000_000] },  // bàn GĐ gỗ tự nhiên/veneer
        'ban-hop':             { entry: [8_000_000,  18_000_000], premium: [18_000_000, 45_000_000] },  // bàn họp 2.4m-3.6m
        'ban-dung':            { entry: [4_500_000,  9_000_000],  premium: [9_000_000,  18_000_000] },  // bàn đứng điều chỉnh
        'ban-cum':             { entry: [12_000_000, 25_000_000], premium: [25_000_000, 60_000_000] },  // cụm bàn modular 4-8 chỗ
      },
      ghe: {
        'ghe-cong-thai-hoc':   { entry: [3_500_000,  9_000_000],  premium: [9_000_000,  28_000_000] },  // ergonomic mesh
        'ghe-da-cao-cap':      { entry: [8_000_000,  18_000_000], premium: [18_000_000, 45_000_000] },  // ghế CEO da thật
        'ghe-hop':             { entry: [1_800_000,  4_000_000],  premium: [4_000_000,  9_000_000]  },  // ghế họp/đào tạo
      },
      sofa: {
        'sofa-don':            { entry: [4_500_000,  10_000_000], premium: [10_000_000, 22_000_000] },
        'sofa-bo-3-cho':       { entry: [12_000_000, 25_000_000], premium: [25_000_000, 55_000_000] },
        'sofa-l-shape':        { entry: [22_000_000, 38_000_000], premium: [38_000_000, 80_000_000] },
      },
      tu: {
        'ke-sach':             { entry: [3_500_000,  7_000_000],  premium: [7_000_000,  15_000_000] },
        'tu-ho-so':            { entry: [4_000_000,  9_000_000],  premium: [9_000_000,  20_000_000] },
        'tu-khoa-nv':          { entry: [3_000_000,  6_500_000],  premium: [6_500_000,  12_000_000] },
      },
    },

    // Hệ số tham khảo khi định giá theo đặc điểm nhìn thấy
    multipliers: {
      materialQuality: {
        'gỗ óc chó (walnut)':         1.5,
        'gỗ sồi tự nhiên':            1.3,
        'gỗ công nghiệp MDF':         1.0,
        'da thật':                    1.4,
        'da PU':                      0.85,
        'lưới 3D cao cấp':            1.15,
        'thép sơn tĩnh điện':         1.0,
      },
      sizeBracket: {
        // VD: bàn 180cm vs 140cm
        small:  0.85,
        medium: 1.0,
        large:  1.25,
        xl:     1.5,
      },
    },

    costPriceRatio: 0.62,   // costPrice ≈ 62% giá bán (gross margin ~38%)
  },

  warrantyByCategory: {
    ban:  '5 năm',
    ghe:  '3 năm',
    sofa: '3 năm',
    tu:   '5 năm',
  },

  // ════════════════════════════════════════════════
  //  CÔNG THỨC MÔ TẢ SẢN PHẨM (BẮT BUỘC)
  // ════════════════════════════════════════════════
  description: {
    shortDesc: {
      length:    [100, 120],   // ký tự
      structure: '1 câu nêu USP nổi bật nhất + đối tượng mục tiêu',
      example:   'Bàn giám đốc gỗ óc chó nguyên khối 180cm — khẳng định đẳng cấp lãnh đạo doanh nghiệp.',
    },

    description: {
      length: [200, 350],
      // Cấu trúc 3 phần BẮT BUỘC trong 1 đoạn liền mạch
      structure: [
        '1. Mở đầu (40-60 ký tự): Câu hook nêu giá trị cốt lõi + đối tượng',
        '2. Đặc điểm (120-200 ký tự): 2-3 chi tiết cụ thể về CHẤT LIỆU + KÍCH THƯỚC + CÔNG NĂNG đặc biệt nhìn thấy được',
        '3. Kết (40-90 ký tự): USP/lợi ích thực dụng + bảo hành/chứng nhận',
      ],
      mustInclude: [
        'Chất liệu chính (suy luận từ ảnh, tả cụ thể: "gỗ óc chó nguyên tấm xử lý dầu tự nhiên", không nói chung chung)',
        'Kích thước hoặc tỷ lệ cảm nhận được (180×90cm hoặc "kích thước XL phù hợp phòng GĐ")',
        'Đối tượng phù hợp (CEO/quản lý/nhân viên/phòng họp 8-10 người)',
        'Lợi ích thực tế (ngồi 8h không mỏi, tải 80kg, chống trầy, bộ nhớ 3 vị trí…)',
      ],
      mustAvoid: [
        'Tính từ rỗng: "đẹp", "tốt", "chất lượng cao" — phải cụ thể',
        'Lặp lại tên sản phẩm trong description',
        'Số liệu không có trong ảnh (đừng bịa "ngả 135°" nếu không nhìn thấy cơ chế)',
      ],
      tone: 'Sang trọng, chính xác kỹ thuật, không sến súa. Như catalogue Knoll/Herman Miller dịch sang tiếng Việt.',
    },

    metaTitle: {
      length: [50, 60],
      formula: '{tên ngắn} | NORDA — {USP 1 từ}',
      example: 'Bàn GĐ Walnut 180cm | NORDA — Đẳng cấp lãnh đạo',
    },

    metaDesc: {
      length: [140, 160],
      formula: 'Mô tả USP + giá khởi điểm + chính sách (bảo hành/giao/lắp). Kết bằng CTA ngầm.',
      example: 'Bàn giám đốc gỗ óc chó nguyên khối 180×90cm. Bảo hành 5 năm, giao lắp miễn phí HCM/HN. Đăng cấp Scandinavian từ 45.9 triệu.',
    },
  },

  policies: [
    'Miễn phí giao hàng đơn từ 5 triệu ₫',
    'Đổi trả 30 ngày không điều kiện',
    'Lắp đặt miễn phí tận nơi',
    'Trả góp 0% từ 6-12 tháng',
  ],

  seo: {
    titleMaxLen: 60,
    descMaxLen:  160,
    keywordRoots: ['nội thất văn phòng', 'NORDA', 'Hải Phòng', 'Scandinavian'],
  },
};

/** Sinh đoạn system prompt chuẩn NORDA để inject vào mọi call Claude. */
function brandSystemPreamble() {
  return `Bạn là NORDA AI — bộ não thương hiệu của công ty nội thất văn phòng cao cấp NORDA.
Bạn TUYỆT ĐỐI tuân thủ HIẾN PHÁP THƯƠNG HIỆU sau (JSON):

${JSON.stringify(NORDA_BRAND, null, 2)}

QUY TẮC BẤT BIẾN — ÁP DỤNG CHO MỌI ENGINE (Claude / GPT / khác):

[A] TÊN & ĐỊNH DANH
- Tên sản phẩm theo naming.nameFormula, ≤ ${NORDA_BRAND.naming.nameMaxLen} ký tự.
- Slug theo naming.slugRule (lowercase, không dấu, gạch nối).
- SKU theo pattern naming.skuPattern (CAT viết hoa: BAN/GHE/SOFA/TU).

[B] MÔ TẢ — QUAN TRỌNG #1
- shortDesc: ${NORDA_BRAND.description.shortDesc.length[0]}-${NORDA_BRAND.description.shortDesc.length[1]} ký tự, theo description.shortDesc.structure.
- description: ${NORDA_BRAND.description.description.length[0]}-${NORDA_BRAND.description.description.length[1]} ký tự, ĐÚNG 3 phần trong description.description.structure.
- BẮT BUỘC chứa cả 4 mục trong description.description.mustInclude (chất liệu cụ thể, kích thước/tỷ lệ, đối tượng, lợi ích thực tế).
- TUYỆT ĐỐI tránh các điều trong description.description.mustAvoid và voice.forbidden.
- metaTitle theo description.metaTitle.formula.
- metaDesc theo description.metaDesc.formula, kết bằng CTA ngầm.

[C] GIÁ — QUAN TRỌNG #2
- BƯỚC 1: Phân loại sản phẩm vào subcategory cụ thể của pricing.marketRanges (ví dụ: "ban-giam-doc" hay "ban-nhan-vien").
- BƯỚC 2: Đánh giá phân khúc (entry hay premium) dựa trên đặc điểm nhìn thấy:
  • Chất liệu cao cấp (gỗ tự nhiên, da thật, lưới 3D Italy) → thiên về premium.
  • Vật liệu công nghiệp (MDF, da PU) → entry.
  • Kích thước XL, thiết kế phức tạp → premium.
- BƯỚC 3: Lấy giá trong khoảng marketRanges[category][subcategory][tier], điều chỉnh theo pricing.multipliers.
- BƯỚC 4: Làm tròn xuống bội số 100,000₫ nếu giá < 10 triệu, bội số 500,000₫ nếu giá ≥ 10 triệu. Kết quả PHẢI kết thúc "00000".
- BƯỚC 5: Trong vision_observations, ghi 1 dòng giải thích định giá: "Phân khúc: X | Tier: Y | Lý do: Z".
- costPrice = round(price × pricing.costPriceRatio).
- oldPrice (nếu badge="sale"): old = price / (1 - sale_pct/100), với sale_pct trong pricing.salePctRange.

[D] BẢO HÀNH & MẶC ĐỊNH
- warranty lấy theo warrantyByCategory tương ứng category.
- Khi sinh prompt ảnh, luôn thêm visual.style + palette, không vi phạm visual.forbidden.

[E] OUTPUT
- JSON THUẦN, không markdown, không comment, không bao bằng \`\`\`.
- Tone tiếng Việt sang trọng, từng câu phải có giá trị thông tin.`;
}

/**
 * Sinh đoạn prompt cụ thể cho 1 category (inject vào user prompt).
 * Trả về string rỗng nếu category không có config.
 */
function categoryGuidance(category) {
  const cfg = getCategoryConfig()[category];
  if (!cfg) return '';
  const lines = [
    `\n═══ CẤU HÌNH RIÊNG CHO DANH MỤC "${cfg.name}" ${cfg.icon || ''} ═══`,
    '',
    '🎯 TẬP TRUNG MÔ TẢ:',
    ...cfg.descriptionFocus.map(s => `  • ${s}`),
    '',
    '✅ BẮT BUỘC NÊU:',
    ...cfg.mustInclude.map(s => `  • ${s}`),
    '',
    '🔑 TỪ KHÓA SEO GỢI Ý: ' + (cfg.keywordsHint || []).join(', '),
    '',
    '💰 YẾU TỐ ĐỊNH GIÁ:',
    ...cfg.priceFactors.map(s => `  • ${s}`),
    '',
    '👥 ĐỐI TƯỢNG MỤC TIÊU: ' + (cfg.targetAudience || ''),
    cfg.toneNote ? '🎨 TONE ĐẶC TRƯNG: ' + cfg.toneNote : '',
    '',
  ];
  return lines.filter(Boolean).join('\n');
}

module.exports = {
  NORDA_BRAND,
  brandSystemPreamble,
  getCategoryConfig,
  updateCategoryConfig,
  categoryGuidance,
};
