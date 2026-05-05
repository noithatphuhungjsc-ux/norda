/**
 * NORDA — Admin Dashboard Logic
 * js/admin.js
 *
 * Quản lý toàn bộ admin dashboard:
 * - Auth guard
 * - Dashboard stats + charts
 * - Orders, Products, Customers, Inventory management
 * - AI analytics
 * - Realtime updates
 */

'use strict';

// ══════════════════════════════════════════
//  ADMIN STATE
// ══════════════════════════════════════════
const AdminState = {
  currentPage: 'dashboard',
  user: null,
  stats: null,
  ordersFilter: 'all',
  productsPage: 1,
  ordersPage: 1,
  customersPage: 1,
  aiHistory: [],
};

// ══════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════
window.addEventListener('DOMContentLoaded', async () => {
  // Auth guard
  if (window.NordaAPI) {
    AdminState.user = await window.NordaAPI.Auth.getMe();
    if (!AdminState.user || !['admin','staff'].includes(AdminState.user.role)) {
      // Show login UI instead of redirect in demo
      console.warn('[Admin] Chưa đăng nhập hoặc không đủ quyền');
    }
  }

  // Load initial page
  admNav('dashboard', document.querySelector('.adm-nav-item.active') || document.querySelector('.adm-nav-item'));
  initAutoRefresh();
});

// ══════════════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════════════
function admNav(page, el) {
  document.querySelectorAll('.adm-nav-item').forEach(i => i.classList.remove('active'));
  if (el) el.classList.add('active');
  document.querySelectorAll('.a-page').forEach(p => p.classList.remove('active'));
  const pageEl = document.getElementById(`ap-${page}`);
  if (pageEl) pageEl.classList.add('active');

  const titles = {
    dashboard:   '📊 Dashboard',
    ai:          '🤖 AI Analytics',
    orders:      '📦 Quản lý đơn hàng',
    products:    '🛍️ Quản lý sản phẩm',
    customers:   '👥 Khách hàng',
    inventory:   '🏭 Kho hàng',
    chattraining:'💬 Đào tạo Chatbot',
    settings:    '⚙️ Cài đặt',
  };
  const titleEl = document.getElementById('admPageTitle');
  if (titleEl) titleEl.textContent = titles[page] || page;

  AdminState.currentPage = page;

  // Load page data
  const loaders = {
    dashboard:   loadDashboard,
    orders:      loadOrders,
    products:    loadAdminProducts,
    customers:   loadCustomers,
    inventory:   loadInventory,
    ai:          initAIPanel,
    chattraining:initChatTraining,
  };
  if (loaders[page]) loaders[page]();
}

// ══════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════
async function loadDashboard() {
  try {
    const data = await window.NordaAPI?.Dashboard.stats();
    if (data?.stats) renderDashboardStats(data.stats);
  } catch (_) {
    renderDashboardStats({
      revenue: 2_400_000_000, revenueChange: 18.2,
      orders: 347,           ordersChange:  12.5,
      customers: 12456,
      pendingOrders: 5,
      lowStockCount: 4,
    });
  }
  renderRevenueChart();
  renderRecentOrders();
}

function renderDashboardStats(s) {
  const fmt = n => new Intl.NumberFormat('vi-VN').format(n);
  const statMap = {
    'stat-revenue':   { val: fmt(s.revenue) + '₫',  change: s.revenueChange },
    'stat-orders':    { val: s.orders,               change: s.ordersChange },
    'stat-customers': { val: fmt(s.customers),        change: null },
    'stat-pending':   { val: s.pendingOrders,         change: null },
  };
  Object.entries(statMap).forEach(([id, info]) => {
    const el = document.getElementById(id);
    if (!el) return;
    const valEl = el.querySelector('.stat-val');
    const chEl  = el.querySelector('.stat-change');
    if (valEl) valEl.textContent = info.val;
    if (chEl && info.change !== null) {
      const up = info.change > 0;
      chEl.className = `stat-change ${up ? 'up' : 'down'}`;
      chEl.textContent = `${up ? '↑' : '↓'} ${Math.abs(info.change)}% so tháng trước`;
    }
  });
  const badgeEl = document.getElementById('pendingBadge');
  if (badgeEl) badgeEl.textContent = s.pendingOrders || 0;
}

function renderRevenueChart() {
  const el = document.getElementById('revenueChart');
  if (!el) return;
  const data   = [180,210,195,240,280,265,310,295,330,285,360,420];
  const months = ['T4','T5','T6','T7','T8','T9','T10','T11','T12','T1','T2','T3'];
  const max    = Math.max(...data);
  el.innerHTML = data.map((v, i) =>
    `<div class="bar-col">
      <div class="bar-val" style="font-size:8px;color:var(--adm-text-2)">${v}M</div>
      <div class="bar primary" style="height:${(v/max)*140}px" title="${months[i]}: ${v}M₫"></div>
      <div class="bar-lbl">${months[i]}</div>
    </div>`
  ).join('');
}

async function renderRecentOrders() {
  const el = document.getElementById('recentOrders');
  if (!el) return;

  let orders;
  try {
    const data = await window.NordaAPI?.Dashboard.recentOrders();
    orders = data?.orders;
  } catch (_) {}

  orders = orders || (typeof ORDERS_DATA !== 'undefined' ? ORDERS_DATA.slice(0,5) : []);

  const statusMap = {
    pending:    { label:'Chờ xử lý',   cls:'st-pending'    },
    confirmed:  { label:'Đã xác nhận', cls:'st-processing' },
    processing: { label:'Đang xử lý',  cls:'st-processing' },
    shipped:    { label:'Đang giao',   cls:'st-shipped'    },
    done:       { label:'Hoàn thành',  cls:'st-done'       },
    cancelled:  { label:'Đã hủy',      cls:'st-cancelled'  },
  };
  const fmtVND = n => new Intl.NumberFormat('vi-VN').format(n) + '₫';

  el.innerHTML = orders.map(o => {
    const st = statusMap[o.status] || { label: o.status, cls: 'st-pending' };
    const name = o.user?.name || o.name || '—';
    return `<tr>
      <td><strong>${o.orderCode || o.id}</strong></td>
      <td>${name}</td>
      <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${o.product || (o.items?.[0]?.name || '—')}</td>
      <td><strong style="color:var(--primary)">${fmtVND(o.total)}</strong></td>
      <td><span class="status-badge ${st.cls}">${st.label}</span></td>
      <td><div class="tbl-action">
        <div class="ta-btn" onclick="viewOrder('${o.orderCode || o.id}')" title="Xem">👁️</div>
        <div class="ta-btn" onclick="editOrder('${o.orderCode || o.id}')" title="Sửa">✏️</div>
      </div></td>
    </tr>`;
  }).join('');
}

// ══════════════════════════════════════════
//  ORDERS
// ══════════════════════════════════════════
async function loadOrders() {
  let orders;
  try {
    const data = await window.NordaAPI?.Orders.list({ page: AdminState.ordersPage, limit: 20, status: AdminState.ordersFilter !== 'all' ? AdminState.ordersFilter : undefined });
    orders = data?.orders;
  } catch (_) {}

  orders = orders || (typeof ORDERS_DATA !== 'undefined' ? ORDERS_DATA : []);

  const el = document.getElementById('ordersTable');
  if (!el) return;

  const statusMap = {
    pending:'st-pending', confirmed:'st-processing', processing:'st-processing',
    shipped:'st-shipped', done:'st-done', cancelled:'st-cancelled',
  };
  const statusLabel = {
    pending:'Chờ xử lý', confirmed:'Đã xác nhận', processing:'Đang xử lý',
    shipped:'Đang giao', done:'Hoàn thành', cancelled:'Đã hủy',
  };
  const fmtVND = n => new Intl.NumberFormat('vi-VN').format(n) + '₫';

  el.innerHTML = orders.map(o => `
    <tr>
      <td><strong>${o.orderCode || o.id}</strong></td>
      <td>${o.user?.name || o.name || '—'}</td>
      <td>${o.phone || o.shippingAddress?.phone || '—'}</td>
      <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${o.product || (o.items?.map(i=>i.name).join(', ') || '—')}</td>
      <td><strong style="color:var(--primary)">${fmtVND(o.total)}</strong></td>
      <td>${o.date || new Date(o.createdAt).toLocaleDateString('vi-VN') || '—'}</td>
      <td><span class="status-badge ${statusMap[o.status] || 'st-pending'}">${statusLabel[o.status] || o.status}</span></td>
      <td><div class="tbl-action">
        <div class="ta-btn" onclick="viewOrder('${o.orderCode || o.id}')">👁️</div>
        <div class="ta-btn" onclick="openUpdateStatus('${o._id || o.id}','${o.status}')">✏️</div>
        <div class="ta-btn red" onclick="confirmCancel('${o._id || o.id}')">🗑️</div>
      </div></td>
    </tr>`).join('');
}

function filterOrders(status) {
  AdminState.ordersFilter = status;
  loadOrders();
}

async function openUpdateStatus(id, currentStatus) {
  const next = {
    pending: 'confirmed', confirmed: 'processing',
    processing: 'shipped', shipped: 'done',
  }[currentStatus] || 'confirmed';
  const note = prompt(`Cập nhật trạng thái đơn? (${currentStatus} → ${next})\nGhi chú (tùy chọn):`);
  if (note === null) return;
  try {
    await window.NordaAPI.Orders.updateStatus(id, next, note);
    showToastAdmin(`✅ Đã cập nhật trạng thái đơn hàng`, '✅');
    loadOrders();
  } catch (err) {
    showToastAdmin(err.message, '❌');
  }
}

async function confirmCancel(id) {
  if (!confirm('Hủy đơn hàng này?')) return;
  const reason = prompt('Lý do hủy:') || 'Khách hàng yêu cầu hủy';
  try {
    await window.NordaAPI.Orders.cancel(id, reason);
    showToastAdmin('Đã hủy đơn hàng', '🗑️');
    loadOrders();
  } catch (err) {
    showToastAdmin(err.message, '❌');
  }
}

function viewOrder(id) { showToastAdmin(`Mở chi tiết đơn ${id}`, '👁️'); }
function editOrder(id) { showToastAdmin(`Chỉnh sửa đơn ${id}`, '✏️'); }

// ══════════════════════════════════════════
//  PRODUCTS (Admin)
// ══════════════════════════════════════════
async function loadAdminProducts() {
  let products;
  try {
    const data = await window.NordaAPI?.Products.list({ page: AdminState.productsPage, limit: 20 });
    products = data?.products;
  } catch (_) {}

  products = products || (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []);
  const el  = document.getElementById('productsTable');
  if (!el) return;

  const catLabel = { ban:'Bàn', ghe:'Ghế', sofa:'Sofa', 'tu-ke':'Tủ & Kệ', tu:'Tủ & Kệ' };
  const fmtVND   = n => new Intl.NumberFormat('vi-VN').format(n) + '₫';

  el.innerHTML = products.map(p => {
    const pid  = p.id || p._id;
    const img  = p.mainImage || p.img || p.images?.[0]?.url || '';
    const cat  = p.category?.name || catLabel[p.cat] || p.cat || '—';
    const stck = p.stock;
    const stCls = stck <= 3 ? 'st-out' : stck <= (p.minStock || 8) ? 'st-low' : 'st-instock';
    const stLbl = stck <= 3 ? '⚠️ Sắp hết' : stck <= (p.minStock || 8) ? 'Tồn thấp' : 'Đủ hàng';
    return `<tr>
      <td><div class="prod-cell">
        <img src="${img}" onerror="this.style.display='none'">
        <div class="prod-cell-info">
          <div class="prod-cell-name">${p.name}</div>
          <div class="prod-cell-brand">${p.brand || '—'}</div>
        </div>
      </div></td>
      <td>${cat}</td>
      <td><strong>${fmtVND(p.price)}</strong>${p.oldPrice || p.old ? `<br><span style="font-size:10px;color:var(--adm-text-2);text-decoration:line-through">${fmtVND(p.oldPrice || p.old)}</span>` : ''}</td>
      <td><span class="status-badge ${stCls}">${stck} sp</span></td>
      <td><strong style="color:var(--green)">${p.soldCount || p.sold || 0}</strong></td>
      <td>${'★'.repeat(Math.round(p.ratingAvg || p.stars || 0))} <span style="font-size:10px;color:var(--adm-text-2)">(${p.ratingCount || p.reviews || 0})</span></td>
      <td><span class="status-badge ${p.status === 'active' || !p.status ? 'st-instock' : 'st-cancelled'}">${p.status === 'active' || !p.status ? 'Đang bán' : p.status}</span></td>
      <td><div class="tbl-action">
        <div class="ta-btn" onclick="editProduct('${pid}')">✏️</div>
        <div class="ta-btn" onclick="duplicateProduct('${pid}')">📋</div>
        <div class="ta-btn red" onclick="deleteProduct('${pid}')">🗑️</div>
      </div></td>
    </tr>`;
  }).join('');

  // Update heading count
  const h = document.querySelector('#ap-products .adm-table-head h3');
  if (h) h.textContent = `Quản lý sản phẩm (${products.length} sp)`;
}

function editProduct(id) { showToastAdmin(`Mở form chỉnh sửa sản phẩm ${id}`, '✏️'); }
function duplicateProduct(id) { showToastAdmin(`Nhân bản sản phẩm ${id}`, '📋'); }
async function deleteProduct(id) {
  if (!confirm('Ẩn sản phẩm này?')) return;
  try {
    await window.NordaAPI.Products.remove(id);
    showToastAdmin('Đã ẩn sản phẩm', '🗑️');
    loadAdminProducts();
  } catch (err) { showToastAdmin(err.message, '❌'); }
}

// ══════════════════════════════════════════
//  CUSTOMERS
// ══════════════════════════════════════════
async function loadCustomers() {
  let customers;
  try {
    const data = await window.NordaAPI?.get('/users', { page: AdminState.customersPage, limit: 20 });
    customers = data?.users;
  } catch (_) {}

  customers = customers || (typeof CUSTOMERS_DATA !== 'undefined' ? CUSTOMERS_DATA : []);
  const el = document.getElementById('customersTable');
  if (!el) return;

  const tierCls = { vip:'st-done', gold:'st-processing', silver:'st-shipped', regular:'st-pending', new:'st-pending', VIP:'st-done', Gold:'st-processing', Silver:'st-shipped', Regular:'st-pending', New:'st-pending' };
  const fmtVND  = n => new Intl.NumberFormat('vi-VN').format(n) + '₫';

  el.innerHTML = customers.map(c => `
    <tr>
      <td><strong>${c.name}</strong></td>
      <td>${c.phone || '—'}</td>
      <td>${c.email || '—'}</td>
      <td style="text-align:center"><strong>${c.totalOrders || c.orders || 0}</strong></td>
      <td><strong style="color:var(--primary)">${fmtVND(c.totalSpend || c.total || 0)}</strong></td>
      <td>${c.lastLogin ? new Date(c.lastLogin).toLocaleDateString('vi-VN') : (c.last || '—')}</td>
      <td><span class="status-badge ${tierCls[c.tier] || 'st-pending'}">${c.displayTier || c.tier || 'New'}</span></td>
      <td><div class="tbl-action">
        <div class="ta-btn" onclick="viewCustomer('${c._id || c.email}')">👁️</div>
        <div class="ta-btn" onclick="emailCustomer('${c.email}')">✉️</div>
      </div></td>
    </tr>`).join('');
}

function viewCustomer(id) { showToastAdmin(`Xem hồ sơ khách hàng ${id}`, '👁️'); }
function emailCustomer(email) { showToastAdmin(`Gửi email tới ${email}`, '✉️'); }

// ══════════════════════════════════════════
//  INVENTORY
// ══════════════════════════════════════════
async function loadInventory() {
  let products;
  try {
    const data = await window.NordaAPI?.Dashboard.lowStock();
    products = data?.products;
    if (!products?.length) {
      const all = await window.NordaAPI?.Products.list({ limit: 50 });
      products = all?.products;
    }
  } catch (_) {}

  products = products || (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []);
  const el = document.getElementById('inventoryTable');
  if (!el) return;

  el.innerHTML = products.map(p => {
    const stck  = p.stock;
    const min   = p.minStock || 10;
    const stCls = stck <= 0 ? 'st-cancelled' : stck <= 3 ? 'st-out' : stck <= min ? 'st-low' : 'st-instock';
    const stLbl = stck <= 0 ? '🚫 Hết hàng' : stck <= 3 ? '⚠️ Sắp hết' : stck <= min ? '⚡ Tồn thấp' : '✅ Đủ hàng';
    return `<tr>
      <td><div class="prod-cell">
        <img src="${p.mainImage || p.img || p.images?.[0]?.url || ''}" onerror="this.style.display='none'">
        <div class="prod-cell-info"><div class="prod-cell-name">${p.name}</div></div>
      </div></td>
      <td>${{ ban:'Bàn',ghe:'Ghế',sofa:'Sofa',tu:'Tủ & Kệ','tu-ke':'Tủ & Kệ' }[p.cat] || p.category?.name || '—'}</td>
      <td><strong>${stck}</strong></td>
      <td>${p.soldCount || p.sold || 0}</td>
      <td>${min}</td>
      <td><span class="status-badge ${stCls}">${stLbl}</span></td>
      <td><button class="adm-btn primary" style="padding:5px 12px;font-size:11px" onclick="importStock('${p.id || p._id}','${p.name}')">Nhập kho</button></td>
    </tr>`;
  }).join('');
}

async function importStock(id, name) {
  const qty = prompt(`Nhập số lượng thêm vào kho cho "${name}":`);
  if (!qty || isNaN(qty)) return;
  try {
    await window.NordaAPI.Products.updateStock(id, +qty, 'increment');
    showToastAdmin(`✅ Đã nhập thêm ${qty} sp vào kho`, '✅');
    loadInventory();
  } catch (err) { showToastAdmin(err.message, '❌'); }
}

// ══════════════════════════════════════════
//  AI ANALYTICS PANEL
// ══════════════════════════════════════════
function initAIPanel() {
  const body = document.getElementById('aiBody');
  if (!body || body.dataset.init) return;
  body.dataset.init = '1';
  body.innerHTML = '';
  addAIMsg('system', `Xin chào! Tôi là **NORDA Intelligence** 🤖\n\nTôi có thể phân tích dữ liệu kinh doanh thực tế từ hệ thống của bạn.\n\nHãy hỏi tôi bất cứ điều gì về kinh doanh, xu hướng, tồn kho hay chiến lược marketing!`);

  const sugs = document.getElementById('aiSugs');
  if (sugs) sugs.innerHTML = [
    ['📊 Doanh thu T3', 'Phân tích doanh thu tháng 3 và xu hướng'],
    ['📦 Tư vấn kho', 'Sản phẩm nào nên nhập thêm tồn kho?'],
    ['📣 Marketing', 'Gợi ý chiến lược marketing tháng tới'],
    ['💰 Tối ưu giá', 'Tối ưu giá bán để tăng doanh thu'],
    ['👥 Phân tích KH', 'Phân tích hành vi khách hàng và RFM'],
  ].map(([label, q]) => `<button class="ai-sug" onclick="askAI('${q}')">${label}</button>`).join('');
}

function addAIMsg(role, text) {
  const body = document.getElementById('aiBody');
  if (!body) return;
  const div = document.createElement('div');
  div.className = `ai-msg ${role}`;
  const formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
  div.innerHTML = `<div class="ai-msg-av">${role === 'system' ? '🤖' : '👨‍💼'}</div><div class="ai-msg-content">${formatted}</div>`;
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
}

async function sendAI() {
  const inp = document.getElementById('aiInp');
  const msg = inp?.value.trim();
  if (!msg) return;
  if (inp) inp.value = '';
  await askAI(msg);
}

async function askAI(msg) {
  addAIMsg('user', msg);
  AdminState.aiHistory.push({ role: 'user', content: msg });

  const body = document.getElementById('aiBody');
  const thinking = document.createElement('div');
  thinking.className = 'ai-thinking';
  thinking.id = 'aiThinking';
  thinking.innerHTML = '<span></span><span></span><span></span>';
  if (body) { body.appendChild(thinking); body.scrollTop = body.scrollHeight; }

  try {
    const data = await window.NordaAPI.AI.analytics(msg);
    document.getElementById('aiThinking')?.remove();
    addAIMsg('system', data.answer);
    AdminState.aiHistory.push({ role: 'assistant', content: data.answer });
  } catch (err) {
    document.getElementById('aiThinking')?.remove();
    addAIMsg('system', `⚠️ ${err.message || 'Không thể kết nối AI. Vui lòng thử lại.'}`);
  }
}

// ══════════════════════════════════════════
//  CHAT TRAINING
// ══════════════════════════════════════════
function initChatTraining() {
  const el = document.getElementById('chatScripts');
  if (!el || el.dataset.init) return;
  el.dataset.init = '1';

  const scripts = typeof CHAT_SCRIPTS !== 'undefined' ? CHAT_SCRIPTS.slice(0, 5) : [];
  el.innerHTML = scripts.map((s, i) => `
    <div style="background:rgba(255,255,255,.04);border:1px solid var(--adm-border);border-radius:var(--r-sm);padding:12px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div style="flex:1">
          <div style="font-size:11px;color:var(--purple-b);font-weight:600;margin-bottom:4px">Trigger:</div>
          <div style="font-size:11px;background:rgba(124,58,237,.15);color:#A78BFA;padding:3px 8px;border-radius:4px;display:inline-block;margin-bottom:6px">${s.trigger.replace(/\|/g,' · ')}</div>
          <div style="font-size:11px;color:var(--adm-text-2);line-height:1.5">${s.response.substring(0, 80)}...</div>
        </div>
        <div class="tbl-action">
          <div class="ta-btn" onclick="editScript(${i})">✏️</div>
          <div class="ta-btn red" onclick="deleteScript(${i})">🗑️</div>
        </div>
      </div>
    </div>`).join('');
}

function editScript(i)   { showToastAdmin(`Mở form chỉnh sửa kịch bản ${i+1}`, '✏️'); }
function deleteScript(i) { showToastAdmin(`Đã xóa kịch bản ${i+1}`, '🗑️'); }
function addChatScript() { showToastAdmin('Mở form thêm kịch bản mới', '📝'); }

async function testChat() {
  const inp  = document.getElementById('testChatInp');
  const msg  = inp?.value.trim();
  if (!msg) return;
  if (inp) inp.value = '';

  const body = document.getElementById('testChatBody');
  if (body) {
    const uDiv = document.createElement('div');
    uDiv.style.cssText = 'padding:8px 16px;font-size:12px;display:flex;justify-content:flex-end';
    uDiv.innerHTML = `<div style="background:var(--primary);color:white;padding:7px 12px;border-radius:12px;max-width:220px">${msg}</div>`;
    body.appendChild(uDiv);
  }

  try {
    const data = await window.NordaAPI.AI.chat([{ role: 'user', content: msg }], 'admin-test');
    const bDiv = document.createElement('div');
    bDiv.style.cssText = 'padding:8px 16px;font-size:12px;display:flex;gap:8px;align-items:flex-start';
    bDiv.innerHTML = `<div style="width:24px;height:24px;border-radius:50%;background:var(--purple);display:flex;align-items:center;justify-content:center;font-size:12px;flex-shrink:0">🤖</div><div style="background:rgba(255,255,255,.08);padding:8px 12px;border-radius:12px;color:var(--adm-text);max-width:240px;line-height:1.5">${data.reply}</div>`;
    if (body) { body.appendChild(bDiv); body.scrollTop = body.scrollHeight; }
  } catch (_) {
    const bDiv = document.createElement('div');
    bDiv.style.cssText = 'padding:8px 16px;font-size:12px;color:var(--adm-text-2)';
    bDiv.textContent = '⚠️ Không kết nối được AI. Kiểm tra API key.';
    if (body) body.appendChild(bDiv);
  }
}

// ══════════════════════════════════════════
//  AUTO REFRESH
// ══════════════════════════════════════════
function initAutoRefresh() {
  // Refresh dashboard stats mỗi 60 giây
  setInterval(() => {
    if (AdminState.currentPage === 'dashboard') renderRecentOrders();
  }, 60_000);
}

// ══════════════════════════════════════════
//  TOAST (Admin dark theme)
// ══════════════════════════════════════════
function showToastAdmin(msg, ic = '✅') {
  if (typeof showToast === 'function') {
    showToast(msg, ic);
  } else {
    console.info(`[Admin] ${ic} ${msg}`);
  }
}

// ══════════════════════════════════════════
//  MOBILE ADMIN DRAWER
// ══════════════════════════════════════════
function toggleAdmDrawer() {
  const sb = document.getElementById('admSidebar');
  if (!sb) return;
  const isOpen = sb.style.display === 'flex';
  sb.style.cssText = isOpen
    ? ''
    : 'display:flex;position:fixed;top:0;left:0;z-index:600;height:100vh;width:260px';
}

// ══════════════════════════════════════════
//  GLOBAL EXPORTS
// ══════════════════════════════════════════
window.admNav          = admNav;
window.filterOrders    = filterOrders;
window.confirmCancel   = confirmCancel;
window.viewOrder       = viewOrder;
window.editOrder       = editOrder;
window.editProduct     = editProduct;
window.deleteProduct   = deleteProduct;
window.duplicateProduct= duplicateProduct;
window.importStock     = importStock;
window.viewCustomer    = viewCustomer;
window.emailCustomer   = emailCustomer;
window.sendAI          = sendAI;
window.askAI           = askAI;
window.testChat        = testChat;
window.editScript      = editScript;
window.deleteScript    = deleteScript;
window.addChatScript   = addChatScript;
window.toggleAdmDrawer = toggleAdmDrawer;
window.openUpdateStatus= openUpdateStatus;
