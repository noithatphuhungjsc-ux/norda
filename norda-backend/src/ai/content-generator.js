// src/ai/content-generator.js — Claude sinh content + 4 image prompt theo NORDA brand
'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const { NORDA_BRAND, brandSystemPreamble, categoryGuidance } = require('./norda-brand');

const getClient = (overrideKey) => new Anthropic.default({
  apiKey: overrideKey || process.env.ANTHROPIC_API_KEY
});

function safeParseJSON(raw) {
  try { return JSON.parse(raw); } catch (_) {}
  const cleaned = raw.replace(/```(?:json)?\s*/g, '').replace(/```\s*/g, '').trim();
  try { return JSON.parse(cleaned); } catch (_) {}
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) { try { return JSON.parse(match[0]); } catch (_) {} }
  throw new Error('Không parse được JSON từ Claude');
}

/**
 * Sinh toàn bộ thông tin sản phẩm + 4 prompt ảnh từ 1 ý tưởng ngắn.
 * @param {{ idea: string, category?: 'ban'|'ghe'|'sofa'|'tu' }} input
 * @returns {Promise<NordaProductDraft>}
 */
async function generateProduct(input) {
  const { idea, category, apiKey } = input;
  if (!idea || !idea.trim()) throw new Error('Thiếu idea');

  const catRules = category ? categoryGuidance(category) : ['ban','ghe','sofa','tu'].map(c=>categoryGuidance(c)).filter(Boolean).join('\n');
  const userPrompt = `Tạo 1 sản phẩm NORDA hoàn chỉnh từ ý tưởng sau:

Ý TƯỞNG: ${idea.trim()}
${category ? `DANH MỤC GỢI Ý: ${category}` : 'Tự chọn danh mục phù hợp.'}

${catRules}

YÊU CẦU OUTPUT — JSON đúng schema sau (không markdown, không comment):
{
  "name":         "Tên sản phẩm theo naming.nameFormula, ≤70 ký tự",
  "slug":         "url-slug-khong-dau",
  "sku":          "NRD-{CAT}-{YYYY}-{NNNN}  với CAT∈{BAN,GHE,SOFA,TU}",
  "brand":        "1 trong naming.brandLines",
  "category":     "ban|ghe|sofa|tu",
  "categorySlug": "ban-lam-viec|ghe-van-phong|sofa-tiep-khach|tu-ke",
  "shortDesc":    "Mô tả ngắn 100-120 ký tự",
  "description":  "Mô tả đầy đủ 200-350 ký tự, đúng tone NORDA",
  "price":        <số VND, kết thúc 00000>,
  "oldPrice":     <số hoặc null>,
  "stock":        <int 5-30>,
  "material":     "Chất liệu chi tiết",
  "warranty":     "Lấy theo warrantyByCategory",
  "origin":       "Việt Nam|Hàn Quốc|Nhật Bản|Italy",
  "weight":       <kg>,
  "dimensions":   "WxDxH cm",
  "colors":       [{"name":"Đen","hex":"#1C1C1A"}, ...],
  "sizes":        ["Tiêu chuẩn", ...],
  "tags":         ["tag1","tag2","tag3","tag4","tag5","tag6"],
  "metaTitle":    "≤60 ký tự",
  "metaDesc":     "≤160 ký tự",
  "badge":        "new|sale|hot|null",
  "imagePrompts": [
    { "filename":"01-main.jpg",    "prompt":"<chi tiết, mở đầu bằng visual.style + palette, kết thúc bằng angle của shots[0]>" },
    { "filename":"02-side.jpg",    "prompt":"..." },
    { "filename":"03-detail.jpg",  "prompt":"..." },
    { "filename":"04-context.jpg", "prompt":"..." }
  ]
}

LƯU Ý:
- imagePrompts phải tả ĐÚNG sản phẩm vừa sinh (không generic).
- Mỗi prompt ảnh BẮT BUỘC mở đầu bằng style+palette từ HIẾN PHÁP, không vi phạm visual.forbidden.
- Trả về JSON THUẦN, không text giải thích.`;

  const client = getClient(apiKey);
  const response = await client.messages.create({
    model:      process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
    max_tokens: 2500,
    system:     brandSystemPreamble(),
    messages:   [{ role: 'user', content: userPrompt }],
  });

  const raw = response.content[0].text;
  const data = safeParseJSON(raw);

  // Validate sơ bộ
  if (!data.name || !data.slug || !data.price) {
    throw new Error('AI output thiếu trường bắt buộc (name/slug/price)');
  }
  if (!Array.isArray(data.imagePrompts) || data.imagePrompts.length !== 4) {
    throw new Error('AI output cần đúng 4 imagePrompts');
  }

  // Chuẩn hóa filename theo NORDA_BRAND.visual.shots (đảm bảo image service nhận đúng tên)
  data.imagePrompts = NORDA_BRAND.visual.shots.map((shot, i) => ({
    filename: shot.filename,
    angle:    shot.angle,
    prompt:   data.imagePrompts[i]?.prompt || `${NORDA_BRAND.visual.style}, ${data.name}, ${shot.angle}`,
  }));

  data._claudeUsage = response.usage;
  return data;
}

module.exports = { generateProduct };
