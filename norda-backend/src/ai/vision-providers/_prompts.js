// src/ai/vision-providers/_prompts.js — Prompts dùng chung giữa Anthropic & OpenAI
'use strict';

const { categoryGuidance } = require('../norda-brand');

function singleProductPrompt({ count, hint = '', category = '' }) {
  const catRules = category ? categoryGuidance(category) : '';
  return `${count} ảnh sản phẩm nội thất văn phòng phía trên.
${hint ? `GỢI Ý TỪ ADMIN: "${hint}"` : ''}
${category ? `DANH MỤC: ${category}` : ''}
${catRules}

NHIỆM VỤ ƯU TIÊN (theo HIẾN PHÁP NORDA):
[#1] MÔ TẢ — viết description ĐÚNG 3 phần (mở đầu hook + đặc điểm cụ thể + USP/bảo hành), bắt buộc nêu CHẤT LIỆU + KÍCH THƯỚC + ĐỐI TƯỢNG + LỢI ÍCH thực tế. Cấm tính từ rỗng.
[#2] GIÁ — chạy đủ 5 bước trong [C] của hiến pháp: subcategory → tier → marketRanges → multipliers → làm tròn. Lý do định giá ghi vào vision_observations.

OUTPUT JSON THUẦN:
{
  "name":         "Tên ≤70 ký tự, theo naming.nameFormula",
  "slug":         "url-slug-khong-dau",
  "sku":          "NRD-{CAT}-{YYYY}-{NNNN}",
  "brand":        "1 trong naming.brandLines",
  "category":     "ban|ghe|sofa|tu",
  "categorySlug": "ban-lam-viec|ghe-van-phong|sofa-tiep-khach|tu-ke",
  "subcategory":  "ban-giam-doc|ban-nhan-vien|ban-hop|ban-dung|ban-cum|ghe-cong-thai-hoc|ghe-da-cao-cap|ghe-hop|sofa-don|sofa-bo-3-cho|sofa-l-shape|ke-sach|tu-ho-so|tu-khoa-nv",
  "shortDesc":    "100-120 ký tự, theo description.shortDesc.structure",
  "description":  "200-350 ký tự, ĐÚNG 3 phần, đủ 4 mustInclude, không vi phạm mustAvoid",
  "price":        <VND, kết thúc 00000, dựa trên marketRanges[category][subcategory][tier] + multipliers>,
  "oldPrice":     <hoặc null. Nếu badge='sale', tính từ price + sale_pct ∈ pricing.salePctRange>,
  "costPrice":    <round(price × pricing.costPriceRatio)>,
  "stock":        <int 5-30>,
  "material":     "Chất liệu CỤ THỂ (vd: 'Gỗ óc chó nguyên tấm xử lý dầu tự nhiên + chân thép sơn tĩnh điện'), không nói chung chung",
  "warranty":     "theo warrantyByCategory",
  "origin":       "Việt Nam|Hàn Quốc|Nhật Bản|Italy",
  "weight":       <kg>,
  "dimensions":   "WxDxH cm (suy luận từ ảnh)",
  "colors":       [{"name":"...","hex":"#..."}, ...] (theo màu thấy trong ảnh),
  "sizes":        ["..."],
  "tags":         ["6-8 tag SEO chứa: nội thất văn phòng, {category}, {chất liệu chính}, NORDA, {USP}"],
  "metaTitle":    "≤60 ký tự theo description.metaTitle.formula",
  "metaDesc":     "140-160 ký tự theo description.metaDesc.formula, kết bằng CTA ngầm",
  "badge":        "new|sale|hot|null",
  "vision_observations": "BẮT BUỘC ghi: 'Phân khúc: <subcategory> | Tier: <entry|premium> | Lý do định giá: <giải thích từ chất liệu/kích thước nhìn thấy>'"
}

KIỂM TRA TRƯỚC KHI XUẤT:
□ description có đủ 3 phần?
□ description nêu cụ thể chất liệu + kích thước + đối tượng + lợi ích thực?
□ price kết thúc "00000" và nằm trong marketRanges[subcategory][tier]?
□ vision_observations giải thích định giá theo format quy định?`;
}

function batchClusterPrompt({ count }) {
  // Inject toàn bộ 4 danh mục để AI tự chọn config phù hợp cho mỗi cluster
  const allCats = ['ban', 'ghe', 'sofa', 'tu']
    .map(c => categoryGuidance(c))
    .filter(Boolean)
    .join('\n');
  return `Bạn nhận được ${count} ảnh sản phẩm nội thất văn phòng (đã gắn nhãn [ẢNH 0], [ẢNH 1]...).

${allCats}

NHIỆM VỤ:
1. Quan sát từng ảnh, nhận diện sản phẩm.
2. GOM NHÓM các ảnh CÙNG 1 SẢN PHẨM (vd: ảnh chính + ảnh side + ảnh chi tiết → 1 cluster).
3. Với mỗi cluster, sinh JSON sản phẩm NORDA HOÀN CHỈNH theo HIẾN PHÁP.

ƯU TIÊN TUYỆT ĐỐI:
[#1] MÔ TẢ — description ≥ 200 ký tự, ĐÚNG 3 phần (hook + đặc điểm + USP), nêu cụ thể chất liệu/kích thước/đối tượng/lợi ích.
[#2] GIÁ — chạy 5 bước [C] hiến pháp: subcategory → tier → marketRanges → multipliers → làm tròn. Lý do ghi trong vision_observations.

OUTPUT JSON THUẦN:
{
  "clusters": [
    {
      "imageIndices": [0, 2, 5],
      "product": {
        "name":"...", "slug":"...", "sku":"NRD-...",
        "brand":"...", "category":"ban|ghe|sofa|tu", "categorySlug":"...",
        "subcategory":"<theo pricing.marketRanges>",
        "shortDesc":"100-120 ký tự",
        "description":"200-350 ký tự, 3 phần đầy đủ, đủ 4 mustInclude",
        "price":<VND, kết thúc 00000, trong marketRanges[subcategory][tier]>,
        "oldPrice":null,
        "costPrice":<round(price × 0.62)>,
        "stock":10,
        "material":"<chất liệu CỤ THỂ, không chung chung>",
        "warranty":"<theo warrantyByCategory>",
        "origin":"...",
        "weight":<kg>, "dimensions":"WxDxH cm",
        "colors":[{"name":"...","hex":"#..."}],
        "sizes":["Tiêu chuẩn"],
        "tags":["6-8 tag SEO"],
        "metaTitle":"≤60 ký tự",
        "metaDesc":"140-160 ký tự, kết bằng CTA ngầm",
        "badge":"new|sale|hot|null",
        "vision_observations":"Phân khúc: <subcategory> | Tier: <entry|premium> | Lý do giá: <từ ảnh>"
      }
    }
  ]
}

QUY TẮC:
- Bỏ qua ảnh không phải nội thất.
- Mỗi ảnh chỉ thuộc 1 cluster.
- imageIndices là 0-based.
- Mỗi product PHẢI pass kiểm tra: 3-phần description + giá đúng range subcategory.`;
}

module.exports = { singleProductPrompt, batchClusterPrompt };
