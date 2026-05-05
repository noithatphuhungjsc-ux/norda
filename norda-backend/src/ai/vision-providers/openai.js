// src/ai/vision-providers/openai.js — GPT-4o / GPT-4o-mini Vision provider
'use strict';

const OpenAI = require('openai');
const { brandSystemPreamble } = require('../norda-brand');

const NAME = 'openai';
const DEFAULT_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const getClient = (apiKey) => new OpenAI({
  apiKey: apiKey || process.env.OPENAI_API_KEY,
});

function safeParseJSON(raw) {
  try { return JSON.parse(raw); } catch (_) {}
  const cleaned = raw.replace(/```(?:json)?\s*/g, '').replace(/```\s*/g, '').trim();
  try { return JSON.parse(cleaned); } catch (_) {}
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) { try { return JSON.parse(match[0]); } catch (_) {} }
  throw new Error(`[${NAME}] Không parse được JSON`);
}

function imgToDataUrl(img) {
  const mt = img.mediaType || 'image/jpeg';
  return `data:${mt};base64,${img.data.toString('base64')}`;
}

async function generateFromImages({ images, hint = '', category, apiKey }) {
  const content = [
    ...images.map(img => ({ type: 'image_url', image_url: { url: imgToDataUrl(img), detail: 'high' } })),
    { type: 'text', text: require('./_prompts').singleProductPrompt({ count: images.length, hint, category }) },
  ];

  const response = await getClient(apiKey).chat.completions.create({
    model: DEFAULT_MODEL,
    max_tokens: 2500,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: brandSystemPreamble() },
      { role: 'user',   content },
    ],
  });

  const data = safeParseJSON(response.choices[0].message.content);
  if (!data.name || !data.slug || !data.price) throw new Error(`[${NAME}] Output thiếu name/slug/price`);
  data._engine = NAME;
  data._model  = DEFAULT_MODEL;
  data._openaiUsage = response.usage;
  return data;
}

async function classifyImageBatch({ images, apiKey }) {
  const blocks = images.flatMap((img, i) => [
    { type: 'text', text: `[ẢNH ${i}] ${img.originalName || ''}` },
    { type: 'image_url', image_url: { url: imgToDataUrl(img), detail: 'high' } },
  ]);

  const content = [
    ...blocks,
    { type: 'text', text: require('./_prompts').batchClusterPrompt({ count: images.length }) },
  ];

  const response = await getClient(apiKey).chat.completions.create({
    model: DEFAULT_MODEL,
    max_tokens: 4500,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: brandSystemPreamble() },
      { role: 'user',   content },
    ],
  });

  const data = safeParseJSON(response.choices[0].message.content);
  if (!Array.isArray(data.clusters)) throw new Error(`[${NAME}] Output thiếu clusters`);
  data._engine = NAME;
  data._model  = DEFAULT_MODEL;
  data._openaiUsage = response.usage;
  return data;
}

async function testKey(apiKey) {
  const r = await getClient(apiKey).chat.completions.create({
    model: DEFAULT_MODEL,
    max_tokens: 10,
    messages: [{ role: 'user', content: 'OK' }],
  });
  return { ok: true, model: DEFAULT_MODEL, tokens: r.usage };
}

module.exports = { name: NAME, model: DEFAULT_MODEL, generateFromImages, classifyImageBatch, testKey };
