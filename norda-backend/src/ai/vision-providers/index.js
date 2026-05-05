// src/ai/vision-providers/index.js — Dispatcher: chọn provider Claude / GPT
'use strict';

const anthropic = require('./anthropic');
const openai    = require('./openai');

const REGISTRY = { anthropic, openai };
const DEFAULT  = process.env.VISION_PROVIDER || 'anthropic';

/**
 * Lấy provider theo tên hoặc default.
 * @param {string} [name] - 'anthropic' | 'openai' | undefined
 */
function getProvider(name) {
  const key = (name || DEFAULT).toLowerCase();
  return REGISTRY[key] || REGISTRY[DEFAULT] || anthropic;
}

function listProviders() {
  return Object.values(REGISTRY).map(p => ({ name: p.name, model: p.model }));
}

module.exports = { getProvider, listProviders, REGISTRY };
