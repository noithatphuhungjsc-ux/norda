/**
 * NORDA — Frontend API Client
 * js/api.js
 *
 * Kết nối frontend với backend REST API.
 * Tự động refresh token khi hết hạn.
 * Tự động fallback về hardcoded data nếu backend chưa sẵn sàng.
 */

'use strict';

const API_BASE = window.NORDA_API_BASE || 'http://localhost:5000/api';
const USE_BACKEND = window.NORDA_USE_BACKEND !== false; // set false để dùng local data

// ══════════════════════════════════════════
//  TOKEN MANAGEMENT
// ══════════════════════════════════════════
const TokenStore = {
  get access()  { try { return localStorage.getItem('norda_access'); } catch(_) { return null; } },
  get refresh() { try { return localStorage.getItem('norda_refresh'); } catch(_) { return null; } },
  set(access, refresh) {
    try {
      localStorage.setItem('norda_access',  access);
      if (refresh) localStorage.setItem('norda_refresh', refresh);
    } catch(_) {}
  },
  clear() {
    try {
      localStorage.removeItem('norda_access');
      localStorage.removeItem('norda_refresh');
    } catch(_) {}
  },
};

// ══════════════════════════════════════════
//  CORE FETCH WRAPPER
// ══════════════════════════════════════════
let _refreshing = null; // prevent concurrent refresh

async function apiFetch(endpoint, options = {}) {
  if (!USE_BACKEND) throw new Error('Backend disabled — using local data');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (TokenStore.access) headers['Authorization'] = `Bearer ${TokenStore.access}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers, signal: controller.signal });
  clearTimeout(timeoutId);

  // Auto-refresh on 401
  if (res.status === 401 && TokenStore.refresh) {
    if (!_refreshing) {
      _refreshing = fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: TokenStore.refresh }),
      }).then(r => r.json()).finally(() => { _refreshing = null; });
    }
    const { access, refresh } = await _refreshing;
    if (access) {
      TokenStore.set(access, refresh);
      headers['Authorization'] = `Bearer ${access}`;
      return fetch(`${API_BASE}${endpoint}`, { ...options, headers }).then(r => r.json());
    } else {
      TokenStore.clear();
      window.dispatchEvent(new Event('norda:logout'));
      throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
    }
  }

  let data;
  try { data = await res.json(); } catch(_) { throw new Error(`API Error ${res.status}: Invalid response`); }
  if (!res.ok) throw new Error(data.message || `API Error ${res.status}`);
  return data;
}

const get  = (url, params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiFetch(qs ? `${url}?${qs}` : url);
};
const post   = (url, body) => apiFetch(url, { method: 'POST',  body: JSON.stringify(body) });
const put    = (url, body) => apiFetch(url, { method: 'PUT',   body: JSON.stringify(body) });
const patch  = (url, body) => apiFetch(url, { method: 'PATCH', body: JSON.stringify(body) });
const del    = (url)       => apiFetch(url, { method: 'DELETE' });

// ══════════════════════════════════════════
//  AUTH API
// ══════════════════════════════════════════
const Auth = {
  async register(name, email, password, phone) {
    const data = await post('/auth/register', { name, email, password, phone });
    TokenStore.set(data.access, data.refresh);
    return data.user;
  },

  async login(email, password) {
    const data = await post('/auth/login', { email, password });
    TokenStore.set(data.access, data.refresh);
    return data.user;
  },

  async logout() {
    try { await post('/auth/logout', {}); } catch (_) {}
    TokenStore.clear();
    window.dispatchEvent(new Event('norda:logout'));
  },

  async getMe() {
    if (!TokenStore.access) return null;
    try {
      const { user } = await get('/auth/me');
      return user;
    } catch (_) { return null; }
  },

  async updateMe(data) {
    const res = await put('/auth/me', data);
    return res.user;
  },

  async changePassword(currentPassword, newPassword) {
    return put('/auth/change-password', { currentPassword, newPassword });
  },

  async forgotPassword(email) {
    return post('/auth/forgot-password', { email });
  },

  async resetPassword(token, password) {
    return put(`/auth/reset-password/${token}`, { password });
  },

  isLoggedIn: () => !!TokenStore.access,
};

// ══════════════════════════════════════════
//  PRODUCTS API
// ══════════════════════════════════════════
const Products = {
  async list(params = {}) {
    try {
      return get('/products', params);
    } catch (_) {
      // Fallback to local PRODUCTS data
      const filtered = (typeof PRODUCTS !== 'undefined') ? PRODUCTS : [];
      return { success: true, products: filtered, total: filtered.length };
    }
  },

  async search(q, params = {}) {
    try {
      return get('/products/search', { q, ...params });
    } catch (_) {
      if (typeof PRODUCTS === 'undefined') return { products: [] };
      const low = q.toLowerCase();
      const found = PRODUCTS.filter(p =>
        p.name.toLowerCase().includes(low) ||
        p.brand.toLowerCase().includes(low) ||
        p.tags?.some(t => t.includes(low))
      );
      return { products: found, total: found.length };
    }
  },

  async getOne(idOrSlug) {
    try {
      return get(`/products/${idOrSlug}`);
    } catch (_) {
      const p = (typeof PRODUCTS !== 'undefined') ? PRODUCTS.find(x => x.id == idOrSlug || x.slug === idOrSlug) : null;
      if (!p) throw new Error('Không tìm thấy sản phẩm');
      return { product: p };
    }
  },

  async getFeatured()    { return get('/products/featured').catch(() => ({ products: (typeof PRODUCTS !== 'undefined') ? PRODUCTS.filter(p => p.badge).slice(0,8) : [] })); },
  async getOnSale()      { return get('/products/on-sale').catch(() => ({ products: (typeof PRODUCTS !== 'undefined') ? PRODUCTS.filter(p => p.old) : [] })); },
  async getNewArrivals() { return get('/products/new-arrivals').catch(() => ({ products: (typeof PRODUCTS !== 'undefined') ? PRODUCTS.filter(p => p.badge==='new') : [] })); },

  // Admin only
  async create(data)            { return post('/products', data); },
  async update(id, data)        { return put(`/products/${id}`, data); },
  async remove(id)              { return del(`/products/${id}`); },
  async updateStock(id, stock, action='set') { return patch(`/products/${id}/stock`, { stock, action }); },
};

// ══════════════════════════════════════════
//  CATEGORIES API
// ══════════════════════════════════════════
const Categories = {
  async list() {
    try { return get('/categories'); }
    catch (_) { return { categories: [] }; }
  },
  async getOne(slug)    { return get(`/categories/${slug}`); },
  async create(data)    { return post('/categories', data); },
  async update(id,data) { return put(`/categories/${id}`, data); },
  async remove(id)      { return del(`/categories/${id}`); },
};

// ══════════════════════════════════════════
//  CART API (server-side)
// ══════════════════════════════════════════
const CartAPI = {
  async get()                             { return get('/cart'); },
  async add(productId, qty=1, color, size){ return post('/cart/add', { productId, qty, color, size }); },
  async update(productId, qty, color, size){ return put('/cart/update', { productId, qty, color, size }); },
  async remove(productId)                 { return del(`/cart/${productId}`); },
  async clear()                           { return del('/cart'); },
};

// ══════════════════════════════════════════
//  ORDERS API
// ══════════════════════════════════════════
const Orders = {
  async create(orderData) {
    const data = await post('/orders', orderData);
    return data.order;
  },

  async myOrders() {
    const data = await get('/orders/my');
    return data.orders;
  },

  async getOne(idOrCode) {
    const data = await get(`/orders/${idOrCode}`);
    return data.order;
  },

  // Admin only
  async list(params = {})          { return get('/orders', params); },
  async updateStatus(id, status, note) { return patch(`/orders/${id}/status`, { status, note }); },
  async cancel(id, reason)         { return patch(`/orders/${id}/cancel`, { reason }); },
  async addTracking(id, trackingCode, carrier) { return patch(`/orders/${id}/tracking`, { trackingCode, carrier }); },
};

// ══════════════════════════════════════════
//  REVIEWS API
// ══════════════════════════════════════════
const Reviews = {
  async forProduct(productId, params={}) { return get(`/reviews/product/${productId}`, params); },
  async create(productId, rating, title, comment, images=[]) {
    return post('/reviews', { productId, rating, title, comment, images });
  },
  async remove(id)     { return del(`/reviews/${id}`); },
  async markHelpful(id){ return patch(`/reviews/${id}/helpful`, {}); },
};

// ══════════════════════════════════════════
//  COUPONS API
// ══════════════════════════════════════════
const Coupons = {
  async validate(code, orderTotal) {
    try {
      return post('/coupons/validate', { code, orderTotal });
    } catch (err) {
      throw new Error(err.message);
    }
  },
  async list()         { return get('/coupons'); },
  async create(data)   { return post('/coupons', data); },
  async update(id,data){ return put(`/coupons/${id}`, data); },
  async remove(id)     { return del(`/coupons/${id}`); },
};

// ══════════════════════════════════════════
//  AI API
// ══════════════════════════════════════════
const AI = {
  async chat(messages, sessionId) {
    return post('/ai/chat', { messages, sessionId });
  },

  async analyzeProduct(text, mode='desc') {
    return post('/ai/analyze-product', { text, mode });
  },

  async seoAnalysis(keyword, productId=null) {
    return post('/ai/seo', { keyword, productId });
  },

  async analytics(question) {
    return post('/ai/analytics', { question });
  },

  async writeContent(type, context, length='medium') {
    return post('/ai/write-content', { type, context, length });
  },

  async suggestPrice(productName, category, material) {
    return post('/ai/suggest-price', { productName, category, material });
  },
};

// ══════════════════════════════════════════
//  DASHBOARD API (Admin)
// ══════════════════════════════════════════
const Dashboard = {
  async stats()        { return get('/dashboard/stats'); },
  async revenue()      { return get('/dashboard/revenue'); },
  async topProducts()  { return get('/dashboard/top-products'); },
  async recentOrders() { return get('/dashboard/recent-orders'); },
  async lowStock()     { return get('/dashboard/low-stock'); },
};

// ══════════════════════════════════════════
//  UPLOAD API
// ══════════════════════════════════════════
const Upload = {
  async productImages(files) {
    if (!TokenStore.access) throw new Error('Cần đăng nhập để upload ảnh');
    const formData = new FormData();
    Array.from(files).forEach(f => formData.append('images', f));
    const res = await fetch(`${API_BASE}/upload/product`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${TokenStore.access}` },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    return data.images;
  },

  async remove(publicId) {
    return del(`/upload/${publicId}`);
  },
};

// ══════════════════════════════════════════
//  PAYMENT API
// ══════════════════════════════════════════
const Payment = {
  async createVNPayUrl(orderId, amount) {
    const data = await post('/payment/vnpay/create', { orderId, amount });
    return data.payUrl;
  },
};

// ══════════════════════════════════════════
//  HEALTH CHECK
// ══════════════════════════════════════════
const checkBackend = async () => {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch (_) {
    console.warn('[NORDA API] Backend không khả dụng — dùng dữ liệu local');
    return false;
  }
};

// ══════════════════════════════════════════
//  EXPORT GLOBAL
// ══════════════════════════════════════════
window.NordaAPI = {
  // config
  setBase: (url) => { window.NORDA_API_BASE = url; },
  enableBackend:  () => { window.NORDA_USE_BACKEND = true; },
  disableBackend: () => { window.NORDA_USE_BACKEND = false; },
  checkBackend,
  // modules
  Auth, Products, Categories,
  Cart: CartAPI, Orders, Reviews,
  Coupons, AI, Dashboard, Upload, Payment,
  // helpers
  get, post, put, patch, del,
  isLoggedIn: Auth.isLoggedIn,
  getToken: () => TokenStore.access,
};

// Auto-init: check backend availability
(async () => {
  const ok = await checkBackend();
  if (ok) {
    console.info('[NORDA API] Backend kết nối thành công:', API_BASE);
    window.NORDA_USE_BACKEND = true;
  } else {
    console.warn('[NORDA API] Chạy ở chế độ offline — dữ liệu local');
    window.NORDA_USE_BACKEND = false;
  }
  window.dispatchEvent(new CustomEvent('norda:ready', { detail: { backendOnline: ok } }));
})();
