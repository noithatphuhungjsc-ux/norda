// src/ai/vision-generator.js — Thin dispatcher: chuyển request đến provider Claude/GPT
'use strict';

const { getProvider } = require('./vision-providers');

/**
 * Sinh content cho 1 sản phẩm từ 1-4 ảnh.
 * @param {object} input
 * @param {string} [input.engine] - 'anthropic' | 'openai' (default theo VISION_PROVIDER env)
 * @param {Array<{data:Buffer, mediaType:string, originalName?:string}>} input.images
 * @param {string} [input.hint]
 * @param {string} [input.category]
 * @param {string} [input.apiKey]
 * @param {string} [input.openaiApiKey] - dùng riêng cho OpenAI nếu engine='openai'
 */
async function generateFromImages(input) {
  const provider = getProvider(input.engine);
  const apiKey = provider.name === 'openai'
    ? (input.openaiApiKey || input.apiKey)
    : input.apiKey;
  return provider.generateFromImages({ ...input, apiKey });
}

/**
 * Phân nhóm + sinh content cho NHIỀU sản phẩm trong 1 batch ảnh.
 * @param {object} input
 * @param {string} [input.engine]
 * @param {Array<{data:Buffer, mediaType:string, originalName:string}>} input.images
 * @param {string} [input.apiKey]
 * @param {string} [input.openaiApiKey]
 */
async function classifyImageBatch(input) {
  const provider = getProvider(input.engine);
  const apiKey = provider.name === 'openai'
    ? (input.openaiApiKey || input.apiKey)
    : input.apiKey;
  const result = await provider.classifyImageBatch({ ...input, apiKey });

  // Map imageNames cho từng cluster
  result.clusters = (result.clusters || []).map(c => ({
    imageIndices: c.imageIndices || [],
    imageNames:   (c.imageIndices || []).map(i => input.images[i]?.originalName).filter(Boolean),
    product:      c.product,
  })).filter(c => c.product?.name && c.imageIndices.length > 0);

  return result;
}

module.exports = { generateFromImages, classifyImageBatch };
