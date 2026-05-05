/**
 * NORDA — Store Frontend Logic
 * js/store.js
 *
 * Quản lý toàn bộ logic cửa hàng:
 * - Cart (local + sync backend)
 * - Navigation / routing
 * - Product rendering
 * - Wishlist
 * - Search
 */

'use strict';

// ══════════════════════════════════════════
//  CART MANAGER
// ══════════════════════════════════════════
const Cart = (() => {
  const STORAGE_KEY = 'norda_cart';

  let items = [];
  try { items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch(_) { items = []; }

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch(_) {}
    Cart.emit('change');
  };

  const listeners = {};
  const emit  = (event) => (listeners[event] || []).forEach(fn => fn(items));
  const on    = (event, fn) => { listeners[event] = listeners[event] || []; listeners[event].push(fn); };

  const add = (product, qty = 1, color = null, size = null) => {
    const key = `${product.id || product._id}_${color}_${size}`;
    const existing = items.find(i => `${i.id || i._id}_${i.color}_${i.size}` === key);
    if (existing) {
      existing.qty = Math.min(existing.qty + qty, product.stock || 99);
    } else {
      items.push({ ...product, qty, color, size, addedAt: Date.now() });
    }
    save();

    // Sync với backend nếu đã đăng nhập
    if (window.NordaAPI?.isLoggedIn()) {
      window.NordaAPI.Cart.add(product.id || product._id, qty, color, size).catch(() => {});
    }

    showCartToast(product.name);
  };

  const update = (id, qty, color, size) => {
    const item = items.find(i => String(i.id || i._id) === String(id) && i.color === color && i.size === size);
    if (!item) return;
    if (qty <= 0) remove(id, color, size);
    else { item.qty = qty; save(); }
  };

  const remove = (id, color, size) => {
    items = items.filter(i => !(String(i.id || i._id) === String(id) && i.color === color && i.size === size));
    save();
  };

  const clear = () => { items = []; save(); };

  const getCount = () => items.reduce((s, i) => s + i.qty, 0);
  const getTotal = () => items.reduce((s, i) => s + i.price * i.qty, 0);
  const getItems = () => [...items];

  const showCartToast = (name) => {
    if (typeof showToast === 'function')
      showToast(`🛒 "${name.length > 32 ? name.substring(0, 32) + '...' : name}" đã thêm vào giỏ!`);
  };

  // Sync from backend after login
  const syncFromBackend = async () => {
    try {
      const { items: serverItems } = await window.NordaAPI.Cart.get();
      if (serverItems?.length) {
        items = serverItems.map(i => ({
          ...i.product, id: i.product._id,
          qty: i.qty, color: i.color, size: i.size,
        }));
        save();
      }
    } catch (_) {}
  };

  window.addEventListener('norda:ready', async ({ detail }) => {
    if (detail.backendOnline && window.NordaAPI?.isLoggedIn()) await syncFromBackend();
  });

  window.addEventListener('norda:logout', clear);

  return { add, update, remove, clear, getCount, getTotal, getItems, save, on, emit };
})();

// ══════════════════════════════════════════
//  WISHLIST
// ══════════════════════════════════════════
const Wishlist = (() => {
  const KEY = 'norda_wishlist';
  let ids = JSON.parse(localStorage.getItem(KEY) || '[]');
  const save = () => localStorage.setItem(KEY, JSON.stringify(ids));
  return {
    toggle: (id) => {
      const has = ids.includes(id);
      ids = has ? ids.filter(x => x !== id) : [...ids, id];
      save();
      return !has;
    },
    has:    (id) => ids.includes(id),
    getAll: ()   => [...ids],
  };
})();

// ══════════════════════════════════════════
//  ROUTER (hash-based SPA)
// ══════════════════════════════════════════
const Router = (() => {
  const routes = {};
  let current  = null;
  let params   = {};

  const parse = (hash) => {
    const [path, ...rest] = (hash.replace('#', '') || 'home').split('/');
    return { path: path || 'home', params: rest };
  };

  const navigate = (path, ...args) => {
    window.location.hash = args.length ? `${path}/${args.join('/')}` : path;
  };

  const handleRoute = () => {
    const { path, params: p } = parse(window.location.hash);
    if (routes[path]) {
      current = path;
      params  = p;
      routes[path](...p);
      // scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
      // update active nav
      document.querySelectorAll('[data-page]').forEach(el => {
        el.classList.toggle('active', el.dataset.page === path);
      });
    }
  };

  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('load', handleRoute);

  return {
    on:       (path, handler) => { routes[path] = handler; },
    navigate,
    current:  () => current,
    params:   () => params,
  };
})();

// ══════════════════════════════════════════
//  PRODUCT CARD RENDERER
// ══════════════════════════════════════════
const ProductCard = {
  render(p, options = {}) {
    const { compact = false, showSold = true } = options;
    const pid    = p.id || p._id;
    const img    = p.mainImage || p.img || (Array.isArray(p.images) ? p.images[0]?.url : null) || '';
    const price  = p.price;
    const old    = p.oldPrice || p.old;
    const pct    = old ? Math.round((1 - price / old) * 100) : 0;
    const badge  = p.badge;
    const inWl   = Wishlist.has(pid);

    const fmtVND = n => new Intl.NumberFormat('vi-VN').format(n) + '₫';
    const starsH = n => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
    const badgeH = badge
      ? `<span class="${badge === 'new' ? 'bn' : badge === 'sale' ? 'bs' : 'bh'}">${badge === 'new' ? 'MỚI' : badge === 'sale' ? 'SALE' : 'HOT'}</span>`
      : '';

    return `
    <div class="pc${compact ? ' compact' : ''}" data-id="${pid}" onclick="Router.navigate('detail','${pid}')">
      <div class="pc-img">
        <img src="${img}" alt="${p.name}" loading="lazy"
             onerror="this.src='https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=400&q=60'">
        <div class="pc-bs">${badgeH}</div>
        ${pct ? `<span class="bp">-${pct}%</span>` : ''}
        <div class="pc-ov">
          <button class="pc-add" onclick="event.stopPropagation();StoreActions.addToCart('${pid}')">
            🛒 Thêm giỏ
          </button>
          <button class="pc-wish${inWl ? ' liked' : ''}"
            onclick="event.stopPropagation();StoreActions.toggleWishlist('${pid}',this)">
            ${inWl ? '♥' : '♡'}
          </button>
        </div>
      </div>
      <div class="pc-body">
        <div class="pc-brand">${p.brand || ''}</div>
        <div class="pc-name">${p.name}</div>
        <div class="pc-rat">
          <span class="stsm">${starsH(p.stars || p.ratingAvg)}</span>
          <span class="rvn">(${p.reviews || p.ratingCount || 0})</span>
        </div>
        <div class="pc-ps">
          ${old ? `<span class="pc-pr">${fmtVND(price)}</span><span class="pc-old">${fmtVND(old)}</span>`
                : `<span class="pc-pr-only">${fmtVND(price)}</span>`}
        </div>
        ${showSold ? `<div class="pc-stk">✓ Còn ${p.stock || 0} · Đã bán ${p.soldCount || p.sold || 0}</div>` : ''}
      </div>
    </div>`;
  },

  renderGrid(products, containerId, options = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!products?.length) {
      el.innerHTML = '<div style="padding:40px;text-align:center;color:var(--text-3)">Không tìm thấy sản phẩm</div>';
      return;
    }
    el.innerHTML = products.map(p => ProductCard.render(p, options)).join('');
  },
};

// ══════════════════════════════════════════
//  STORE ACTIONS
// ══════════════════════════════════════════
const StoreActions = {
  cachedProducts: [],

  async loadProducts(params = {}) {
    try {
      const data = await window.NordaAPI.Products.list(params);
      this.cachedProducts = data.products || [];
      return data;
    } catch (err) {
      console.warn('Product load failed, using local data:', err.message);
      const local = typeof PRODUCTS !== 'undefined' ? PRODUCTS : [];
      this.cachedProducts = local;
      return { products: local, total: local.length };
    }
  },

  getProduct(id) {
    return this.cachedProducts.find(p => (p.id || p._id) == id || p.slug === id);
  },

  addToCart(idOrSlug) {
    const product = this.getProduct(idOrSlug);
    if (!product) { showToast('Sản phẩm không tồn tại', '⚠️'); return; }
    const qty = +(document.getElementById('qtyV')?.value || 1);
    Cart.add(product, qty);
    updateCartBadge();
  },

  toggleWishlist(id, btn) {
    const added = Wishlist.toggle(id);
    if (btn) {
      btn.classList.toggle('liked', added);
      btn.textContent = added ? '♥' : '♡';
    }
    showToast(added ? '❤️ Đã thêm vào yêu thích' : '💔 Đã bỏ yêu thích');
  },

  async searchProducts(q) {
    if (!q?.trim()) return [];
    try {
      const { products } = await window.NordaAPI.Products.search(q);
      return products;
    } catch (_) {
      const low = q.toLowerCase();
      return (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []).filter(p =>
        p.name.toLowerCase().includes(low) || p.brand?.toLowerCase().includes(low)
      );
    }
  },

  async submitOrder(orderData) {
    // Validate cart
    const cartItems = Cart.getItems();
    if (!cartItems.length) throw new Error('Giỏ hàng trống');

    const items = cartItems.map(i => ({
      productId: i.id || i._id, qty: i.qty,
      color: i.color, size: i.size,
    }));

    let order;
    try {
      order = await window.NordaAPI.Orders.create({ ...orderData, items });
    } catch (err) {
      // Fallback: fake order for demo
      if (!window.NordaAPI?.isLoggedIn() || !USE_BACKEND) {
        order = {
          orderCode: '#NORDA-' + String(Math.floor(Math.random() * 90000) + 10000),
          total: Cart.getTotal(),
          status: 'pending',
        };
      } else throw err;
    }

    Cart.clear();
    updateCartBadge();
    return order;
  },

  async validateCoupon(code, orderTotal) {
    if (!code?.trim()) return null;
    try {
      return await window.NordaAPI.Coupons.validate(code.toUpperCase(), orderTotal);
    } catch (err) {
      throw new Error(err.message || 'Mã giảm giá không hợp lệ');
    }
  },
};

// ══════════════════════════════════════════
//  CART BADGE UPDATER
// ══════════════════════════════════════════
const updateCartBadge = () => {
  const n = Cart.getCount();
  document.querySelectorAll('#cartCnt, .cart-cnt, #mobBadge').forEach(el => {
    el.textContent = n;
  });
};

Cart.on('change', updateCartBadge);

// ══════════════════════════════════════════
//  TOAST HELPER
// ══════════════════════════════════════════
let _toastTimer;
function showToast(msg, ic = '✅') {
  clearTimeout(_toastTimer);
  const t = document.getElementById('toast');
  if (!t) return;
  const icEl  = t.querySelector('#toastIc,  .t-ic,  .toast-ic');
  const txtEl = t.querySelector('#toastTxt, .t-txt, .toast-txt');
  if (icEl)  icEl.textContent  = ic;
  if (txtEl) txtEl.textContent = msg;
  else if (t.childNodes[1]) t.childNodes[1].textContent = msg;
  t.classList.add('show');
  _toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

// ══════════════════════════════════════════
//  PAGINATION HELPER
// ══════════════════════════════════════════
function buildPagination(current, total, onPage) {
  if (total <= 1) return '';
  let html = '';
  if (current > 1) html += `<button class="pg-btn" onclick="${onPage}(${current - 1})">‹</button>`;
  for (let i = Math.max(1, current - 2); i <= Math.min(total, current + 2); i++)
    html += `<button class="pg-btn${i === current ? ' active' : ''}" onclick="${onPage}(${i})">${i}</button>`;
  if (current < total) html += `<button class="pg-btn" onclick="${onPage}(${current + 1})">›</button>`;
  return html;
}

// ══════════════════════════════════════════
//  FORMAT HELPERS
// ══════════════════════════════════════════
const fmtVND   = n  => new Intl.NumberFormat('vi-VN').format(n) + '₫';
const fmtStars = n  => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
const calcPct  = (o, n) => o ? Math.round((1 - n / o) * 100) : 0;

// ══════════════════════════════════════════
//  EXPORT TO WINDOW
// ══════════════════════════════════════════
window.NordaStore = {
  Cart, Wishlist, Router,
  ProductCard, StoreActions,
  updateCartBadge, showToast,
  buildPagination, fmtVND, fmtStars, calcPct,
};

// Also expose commonly used functions globally for inline onclick compatibility
window.Cart          = Cart;
window.Wishlist      = Wishlist;
window.Router        = Router;
window.StoreActions  = StoreActions;
window.showToast     = showToast;
window.fmtVND        = fmtVND;
window.updateCartBadge = updateCartBadge;
