// src/ai/image-client.js — HTTP client gửi job đến Image Generator Service
// Contract chi tiết: docs/IMAGE-SERVICE-CONTRACT.md
'use strict';

const { NORDA_BRAND } = require('./norda-brand');
const logger = require('../utils/logger');

/**
 * Gửi job sinh ảnh sang dịch vụ ngoài.
 * Image service phải GHI file vào output_dir theo đúng filename trong shots[].
 * Khi xong, image service POST callback_url với schema trong CONTRACT.md.
 *
 * @param {object} job
 * @param {string} job.requestId   - id duy nhất, dùng để khớp callback
 * @param {string} job.slug        - slug sản phẩm (= tên folder)
 * @param {string} job.outputDir   - đường dẫn tuyệt đối folder lưu ảnh
 * @param {Array}  job.shots       - [{filename, angle, prompt}]
 * @returns {Promise<{ok: boolean, status: number, body: any}>}
 */
async function dispatchImageJob(job) {
  const url = job.serviceUrl || process.env.IMAGE_SERVICE_URL;
  if (!url) {
    logger.warn('Image service URL chưa cấu hình — bỏ qua dispatch, sản phẩm sẽ ở trạng thái image_pending');
    return { ok: false, status: 0, body: { error: 'Image service URL not configured' } };
  }

  const callbackBase = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;

  const payload = {
    request_id:  job.requestId,
    slug:        job.slug,
    output_dir:  job.outputDir,
    brand_guide: {
      style:        NORDA_BRAND.visual.style,
      palette:      NORDA_BRAND.visual.palette,
      forbidden:    NORDA_BRAND.visual.forbidden,
      aspect_ratio: NORDA_BRAND.visual.aspectRatio,
      resolution:   NORDA_BRAND.visual.resolution,
    },
    shots:        job.shots,
    callback_url: `${callbackBase}/api/ai/image-callback`,
  };

  const headers = { 'Content-Type': 'application/json' };
  const tok = job.serviceToken || process.env.IMAGE_SERVICE_TOKEN;
  if (tok) headers['Authorization'] = `Bearer ${tok}`;

  try {
    const r = await fetch(url.replace(/\/$/, '') + '/generate', {
      method:  'POST',
      headers,
      body:    JSON.stringify(payload),
      signal:  AbortSignal.timeout(15000),  // 15s để service ack, không phải hoàn thành
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) {
      logger.warn(`Image service nack ${r.status}: ${JSON.stringify(body)}`);
    }
    return { ok: r.ok, status: r.status, body };
  } catch (err) {
    logger.error(`Image service unreachable: ${err.message}`);
    return { ok: false, status: 0, body: { error: err.message } };
  }
}

module.exports = { dispatchImageJob };
