// src/ai/vision-providers/anthropic.js — Claude Sonnet 4.5 Vision provider
'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const { brandSystemPreamble } = require('../norda-brand');

const NAME = 'anthropic';
const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5';

const getClient = (apiKey) => new Anthropic.default({
  apiKey: apiKey || process.env.ANTHROPIC_API_KEY,
});

function safeParseJSON(raw) {
  try { return JSON.parse(raw); } catch (_) {}
  const cleaned = raw.replace(/```(?:json)?\s*/g, '').replace(/```\s*/g, '').trim();
  try { return JSON.parse(cleaned); } catch (_) {}
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) { try { return JSON.parse(match[0]); } catch (_) {} }
  throw new Error(`[${NAME}] Không parse được JSON`);
}

async function generateFromImages({ images, hint = '', category, apiKey }) {
  const imageBlocks = images.map(img => ({
    type: 'image',
    source: { type: 'base64', media_type: img.mediaType || 'image/jpeg', data: img.data.toString('base64') },
  }));

  const prompt = require('./_prompts').singleProductPrompt({ count: images.length, hint, category });

  const response = await getClient(apiKey).messages.create({
    model: DEFAULT_MODEL,
    max_tokens: 2500,
    system: brandSystemPreamble(),
    messages: [{ role: 'user', content: [...imageBlocks, { type: 'text', text: prompt }] }],
  });

  const data = safeParseJSON(response.content[0].text);
  if (!data.name || !data.slug || !data.price) throw new Error(`[${NAME}] Output thiếu name/slug/price`);
  data._engine = NAME;
  data._model  = DEFAULT_MODEL;
  data._claudeUsage = response.usage;
  return data;
}

async function classifyImageBatch({ images, apiKey }) {
  const blocks = images.map((img, i) => [
    { type: 'text', text: `[ẢNH ${i}] ${img.originalName || ''}` },
    {
      type: 'image',
      source: { type: 'base64', media_type: img.mediaType || 'image/jpeg', data: img.data.toString('base64') },
    },
  ]).flat();

  const prompt = require('./_prompts').batchClusterPrompt({ count: images.length });

  const response = await getClient(apiKey).messages.create({
    model: DEFAULT_MODEL,
    max_tokens: 4500,
    system: brandSystemPreamble(),
    messages: [{ role: 'user', content: [...blocks, { type: 'text', text: prompt }] }],
  });

  const data = safeParseJSON(response.content[0].text);
  if (!Array.isArray(data.clusters)) throw new Error(`[${NAME}] Output thiếu clusters`);
  data._engine = NAME;
  data._model  = DEFAULT_MODEL;
  data._claudeUsage = response.usage;
  return data;
}

async function testKey(apiKey) {
  const r = await getClient(apiKey).messages.create({
    model: DEFAULT_MODEL,
    max_tokens: 10,
    messages: [{ role: 'user', content: 'OK' }],
  });
  return { ok: true, model: DEFAULT_MODEL, tokens: r.usage };
}

module.exports = { name: NAME, model: DEFAULT_MODEL, generateFromImages, classifyImageBatch, testKey };
