/**
 * NORDA — Supabase Client
 * js/supabase-client.js
 *
 * Kết nối frontend trực tiếp với Supabase (thay thế Express backend).
 * Sử dụng supabase-js CDN.
 */

'use strict';

// ══════════════════════════════════════════
//  SUPABASE CONFIG
// ══════════════════════════════════════════
const SUPABASE_URL = window.NORDA_SUPABASE_URL || 'https://wmnjodlhuwepcmsquczq.supabase.co';
const SUPABASE_ANON_KEY = window.NORDA_SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndtbmpvZGxodXdlcGNtc3F1Y3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3MjA0OTIsImV4cCI6MjA4OTI5NjQ5Mn0.BojbkvFCbkF1J40T_R_0mXX7Tq5xhMYXqgtHzz43VUw';

let _supabase = null;

function getSupabase() {
  if (!_supabase) {
    if (typeof window.supabase === 'undefined' || !window.supabase.createClient) {
      console.warn('[NORDA] Supabase JS not loaded — running offline');
      return null;
    }
    _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return _supabase;
}

// ══════════════════════════════════════════
//  MAPPER: Supabase snake_case → Frontend camelCase
// ══════════════════════════════════════════
function mapProduct(p) {
  if (!p) return p;
  return {
    ...p,
    _id: p.id,
    oldPrice: p.old_price, old: p.old_price,
    mainImage: p.main_image, img: p.main_image,
    soldCount: p.sold_count, sold: p.sold_count,
    ratingAvg: p.rating_avg, stars: Math.round(p.rating_avg || 0),
    ratingCount: p.rating_count, reviews: p.rating_count,
    isActive: p.is_active,
    mat: p.material, wrt: p.warranty,
  };
}

// ══════════════════════════════════════════
//  AUTH
// ══════════════════════════════════════════
const SupaAuth = {
  async register(name, email, password, phone) {
    const sb = getSupabase();
    if (!sb) throw new Error('Supabase chưa sẵn sàng');
    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { data: { name, phone } }
    });
    if (error) throw new Error(error.message);
    return data.user;
  },

  async login(email, password) {
    const sb = getSupabase();
    if (!sb) throw new Error('Supabase chưa sẵn sàng');
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return data.user;
  },

  async logout() {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    window.dispatchEvent(new Event('norda:logout'));
  },

  async getMe() {
    const sb = getSupabase();
    if (!sb) return null;
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    // Get profile
    const { data: profile } = await sb.from('profiles').select('*').eq('id', user.id).single();
    return { ...user, ...profile };
  },

  async updateMe(updates) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data: { user } } = await sb.auth.getUser();
    if (!user) throw new Error('Chưa đăng nhập');
    const { data, error } = await sb.from('profiles').update(updates).eq('id', user.id).select().single();
    if (error) throw new Error(error.message);
    return data;
  },

  isLoggedIn() {
    const sb = getSupabase();
    if (!sb) return false;
    // Sync check using stored session
    try {
      const stored = localStorage.getItem('sb-wmnjodlhuwepcmsquczq-auth-token');
      return !!stored;
    } catch (_) { return false; }
  },

  async changePassword(newPassword) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  },

  async forgotPassword(email) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { error } = await sb.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  },
};

// ══════════════════════════════════════════
//  PRODUCTS
// ══════════════════════════════════════════
const SupaProducts = {
  async list(params = {}) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    let query = sb.from('products').select('*', { count: 'exact' }).eq('is_active', true);
    if (params.category) query = query.eq('category', params.category);
    if (params.sort === 'price_asc') query = query.order('price', { ascending: true });
    else if (params.sort === 'price_desc') query = query.order('price', { ascending: false });
    else if (params.sort === 'newest') query = query.order('created_at', { ascending: false });
    else if (params.sort === 'best_selling') query = query.order('sold_count', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    const page = parseInt(params.page) || 1;
    const limit = Math.min(parseInt(params.limit) || 12, 100);
    query = query.range((page - 1) * limit, page * limit - 1);

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return { products: (data || []).map(mapProduct), total: count || 0 };
  },

  async search(q, params = {}) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data, error } = await sb.from('products')
      .select('*')
      .eq('is_active', true)
      .or(`name.ilike.%${q}%,brand.ilike.%${q}%,category.ilike.%${q}%`)
      .limit(20);
    if (error) throw new Error(error.message);
    return { products: (data || []).map(mapProduct), total: data?.length || 0 };
  },

  async getOne(idOrSlug) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    let { data, error } = await sb.from('products').select('*').eq('slug', idOrSlug).single();
    if (error || !data) {
      ({ data, error } = await sb.from('products').select('*').eq('id', idOrSlug).single());
    }
    if (error) throw new Error('Không tìm thấy sản phẩm');
    return { product: mapProduct(data) };
  },

  async getFeatured() {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data } = await sb.from('products').select('*').eq('is_active', true).not('badge', 'is', null).limit(8);
    return { products: (data || []).map(mapProduct) };
  },

  async getOnSale() {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data } = await sb.from('products').select('*').eq('is_active', true).not('old_price', 'is', null).limit(12);
    return { products: (data || []).map(mapProduct) };
  },

  async getNewArrivals() {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data } = await sb.from('products').select('*').eq('is_active', true).eq('badge', 'new').limit(8);
    return { products: (data || []).map(mapProduct) };
  },

  // Admin
  async create(productData) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data, error } = await sb.from('products').insert(productData).select().single();
    if (error) throw new Error(error.message);
    return data;
  },

  async update(id, productData) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data, error } = await sb.from('products').update(productData).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data;
  },

  async remove(id) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { error } = await sb.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },
};

// ══════════════════════════════════════════
//  CATEGORIES
// ══════════════════════════════════════════
const SupaCategories = {
  async list() {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data, error } = await sb.from('categories').select('*').eq('is_active', true);
    if (error) throw new Error(error.message);
    return { categories: data || [] };
  },
};

// ══════════════════════════════════════════
//  ORDERS
// ══════════════════════════════════════════
const SupaOrders = {
  async create(orderData) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data: { user } } = await sb.auth.getUser();
    const { data, error } = await sb.from('orders').insert({
      ...orderData,
      user_id: user?.id || null,
    }).select().single();
    if (error) throw new Error(error.message);
    return { order: data };
  },

  async myOrders() {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data: { user } } = await sb.auth.getUser();
    if (!user) throw new Error('Chưa đăng nhập');
    const { data, error } = await sb.from('orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { orders: data || [] };
  },

  async getOne(idOrCode) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    let { data } = await sb.from('orders').select('*').eq('order_code', idOrCode).single();
    if (!data) ({ data } = await sb.from('orders').select('*').eq('id', idOrCode).single());
    return { order: data };
  },

  // Admin
  async list(params = {}) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data, error, count } = await sb.from('orders').select('*', { count: 'exact' }).order('created_at', { ascending: false }).limit(50);
    if (error) throw new Error(error.message);
    return { orders: data || [], total: count || 0 };
  },

  async updateStatus(id, status, note) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const updates = { status };
    if (note) updates.note = note;
    const { data, error } = await sb.from('orders').update(updates).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data;
  },
};

// ══════════════════════════════════════════
//  REVIEWS
// ══════════════════════════════════════════
const SupaReviews = {
  async forProduct(productId, params = {}) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data, error } = await sb.from('reviews').select('*').eq('product_id', productId).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { reviews: data || [] };
  },

  async create(productId, rating, title, comment) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data: { user } } = await sb.auth.getUser();
    if (!user) throw new Error('Cần đăng nhập để đánh giá');
    const { data, error } = await sb.from('reviews').insert({
      product_id: productId, user_id: user.id,
      user_name: user.user_metadata?.name || user.email,
      rating, title, comment,
    }).select().single();
    if (error) throw new Error(error.message);
    return data;
  },
};

// ══════════════════════════════════════════
//  COUPONS
// ══════════════════════════════════════════
const SupaCoupons = {
  async validate(code, orderTotal) {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const { data, error } = await sb.from('coupons').select('*').eq('code', code.toUpperCase()).eq('is_active', true).single();
    if (error || !data) throw new Error('Mã giảm giá không hợp lệ');
    if (data.expires_at && new Date(data.expires_at) < new Date()) throw new Error('Mã đã hết hạn');
    if (data.usage_limit && data.used_count >= data.usage_limit) throw new Error('Mã đã hết lượt sử dụng');
    if (orderTotal < data.min_order) throw new Error(`Đơn tối thiểu ${data.min_order.toLocaleString('vi-VN')}₫`);

    let discount = data.type === 'percent' ? orderTotal * data.value / 100 : data.value;
    if (data.max_discount) discount = Math.min(discount, data.max_discount);
    return { coupon: data, discount, finalTotal: orderTotal - discount };
  },
};

// ══════════════════════════════════════════
//  DASHBOARD (Admin)
// ══════════════════════════════════════════
const SupaDashboard = {
  async stats() {
    const sb = getSupabase();
    if (!sb) throw new Error('Offline');
    const [products, orders, reviews] = await Promise.all([
      sb.from('products').select('id', { count: 'exact', head: true }),
      sb.from('orders').select('id, total', { count: 'exact' }),
      sb.from('reviews').select('id', { count: 'exact', head: true }),
    ]);
    const totalRevenue = (orders.data || []).reduce((s, o) => s + (o.total || 0), 0);
    return {
      totalProducts: products.count || 0,
      totalOrders: orders.count || 0,
      totalReviews: reviews.count || 0,
      totalRevenue,
    };
  },
};

// ══════════════════════════════════════════
//  HEALTH CHECK
// ══════════════════════════════════════════
const checkSupabase = async () => {
  try {
    const sb = getSupabase();
    if (!sb) return false;
    const { error } = await sb.from('categories').select('id').limit(1);
    return !error;
  } catch (_) {
    return false;
  }
};

// ══════════════════════════════════════════
//  MAP TO window.NordaAPI (backward compatible)
// ══════════════════════════════════════════
window.NordaAPI = {
  checkBackend: checkSupabase,
  Auth: SupaAuth,
  Products: SupaProducts,
  Categories: SupaCategories,
  Orders: SupaOrders,
  Reviews: SupaReviews,
  Coupons: SupaCoupons,
  Dashboard: SupaDashboard,
  Cart: {
    get: async () => ({ items: [] }),
    add: async () => {},
    update: async () => {},
    remove: async () => {},
    clear: async () => {},
  },
  AI: {
    chat: async () => ({ reply: 'AI đang được cấu hình...' }),
    analyzeProduct: async () => ({}),
  },
  isLoggedIn: () => SupaAuth.isLoggedIn(),
  getToken: () => null,
  get: async () => ({}),
  post: async () => ({}),
  put: async () => ({}),
  patch: async () => ({}),
  del: async () => ({}),
};

// Auto-init
(async () => {
  const ok = await checkSupabase();
  if (ok) {
    console.info('[NORDA] Supabase kết nối thành công:', SUPABASE_URL);
    window.NORDA_USE_BACKEND = true;
  } else {
    console.warn('[NORDA] Chạy ở chế độ offline — dữ liệu local');
    window.NORDA_USE_BACKEND = false;
  }
  window.dispatchEvent(new CustomEvent('norda:ready', { detail: { backendOnline: ok } }));
})();
