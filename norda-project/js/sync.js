/**
 * NORDA — Dual-Screen Sync Module
 * js/sync.js
 *
 * Đồng bộ real-time giữa Admin (màn hình 1) và Store Preview (màn hình 2)
 * Sử dụng BroadcastChannel API để giao tiếp giữa các tab/window.
 *
 * Admin gửi:  product updates, order status, theme changes, highlight, scroll
 * Store nhận: auto-refresh sections, highlight products, show notifications
 */

'use strict';

const NordaSync = (() => {
  const CHANNEL_NAME = 'norda_dual_screen';
  let channel = null;
  let role = null; // 'admin' | 'preview'
  let previewWindow = null;
  let listeners = {};
  let connected = false;
  let heartbeatTimer = null;
  let peerAlive = false;
  let lastPeerPing = 0;

  // ── Init ─────────────────────────────────────
  const init = (myRole) => {
    role = myRole;
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (e) => handleMessage(e.data);
      connected = true;

      // Heartbeat: gửi ping mỗi 2 giây
      heartbeatTimer = setInterval(() => {
        send('_ping', { role, time: Date.now() });
        // Nếu > 5 giây không nhận ping từ peer → peer offline
        if (lastPeerPing && Date.now() - lastPeerPing > 5000) {
          peerAlive = false;
          emit('peer-status', { alive: false });
        }
      }, 2000);

      // Announce
      send('_announce', { role });

    } catch (_) {
      console.warn('[NordaSync] BroadcastChannel not supported');
    }
  };

  const destroy = () => {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (channel) channel.close();
    connected = false;
  };

  // ── Messaging ────────────────────────────────
  const send = (type, data = {}) => {
    if (!channel || !connected) return;
    channel.postMessage({ type, from: role, timestamp: Date.now(), ...data });
  };

  const handleMessage = (msg) => {
    // Heartbeat
    if (msg.type === '_ping' && msg.role !== role) {
      peerAlive = true;
      lastPeerPing = Date.now();
      emit('peer-status', { alive: true, role: msg.role });
      return;
    }
    if (msg.type === '_announce' && msg.role !== role) {
      peerAlive = true;
      lastPeerPing = Date.now();
      send('_announce_ack', { role });
      emit('peer-connected', { peerRole: msg.role });
      emit('peer-status', { alive: true });
      return;
    }
    if (msg.type === '_announce_ack' && msg.role !== role) {
      peerAlive = true;
      lastPeerPing = Date.now();
      emit('peer-connected', { peerRole: msg.role });
      emit('peer-status', { alive: true });
      return;
    }

    // Forward to listeners
    emit(msg.type, msg);
  };

  // ── Event system ─────────────────────────────
  const on = (event, fn) => {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(fn);
  };

  const off = (event, fn) => {
    if (!listeners[event]) return;
    listeners[event] = listeners[event].filter(f => f !== fn);
  };

  const emit = (event, data) => {
    (listeners[event] || []).forEach(fn => fn(data));
  };

  // ── Admin Actions ────────────────────────────

  /** Mở cửa sổ Store Preview trên màn hình 2 */
  const openPreview = async () => {
    // Build absolute preview URL
    const base = window.location.origin + window.location.pathname.replace(/[^/]*$/, '');
    const previewUrl = new URL('index.html', base);
    previewUrl.searchParams.set('mode', 'preview');

    // ── Mở preview trên cùng màn hình (màn hình 1) ──
    const scrW = Math.round(window.screen.availWidth / 2);
    const scrH = window.screen.availHeight;

    const features = [
      `width=${scrW}`,
      `height=${scrH}`,
      `left=${scrW}`,
      `top=0`,
      `menubar=no`,
      `toolbar=no`,
      `location=no`,
      `status=no`,
      `resizable=yes`,
      `scrollbars=yes`
    ].join(',');

    previewWindow = window.open(previewUrl.href, 'norda_preview', features);

    // Nếu popup bị chặn → thử mở tab mới
    if (!previewWindow) {
      previewWindow = window.open(previewUrl.href, '_blank');
    }

    if (!previewWindow) {
      console.warn('[NordaSync] Popup bị chặn! Hãy cho phép popup từ trang này.');
      return null;
    }

    return previewWindow;
  };

  /** Gửi update sản phẩm → Preview auto-refresh */
  const syncProduct = (productId, changes) => {
    send('product-update', { productId, changes });
  };

  /** Gửi update đơn hàng */
  const syncOrder = (orderId, status) => {
    send('order-update', { orderId, status });
  };

  /** Gửi đổi theme → Preview đổi theo */
  const syncTheme = (themeName) => {
    send('theme-change', { theme: themeName });
  };

  /** Highlight 1 sản phẩm trên Preview */
  const highlightProduct = (productId) => {
    send('highlight-product', { productId });
  };

  /** Cuộn Preview đến 1 section */
  const scrollTo = (section) => {
    send('scroll-to', { section });
  };

  /** Navigate Preview đến trang cụ thể */
  const navigateTo = (page, data) => {
    send('navigate', { page, data });
  };

  /** Gửi thay đổi settings */
  const syncSettings = (settings) => {
    send('settings-update', { settings });
  };

  /** Gửi flash sale update */
  const syncFlashSale = (enabled, endTime) => {
    send('flash-sale', { enabled, endTime });
  };

  /** Gửi notification đến preview */
  const sendNotification = (message, type = 'info') => {
    send('notification', { message, type });
  };

  /** Request preview screenshot/status */
  const requestStatus = () => {
    send('status-request', {});
  };

  return {
    init, destroy, send, on, off,
    openPreview,
    get isPeerAlive() { return peerAlive; },
    get isConnected() { return connected; },
    get previewWindow() { return previewWindow; },
    // Admin actions
    syncProduct, syncOrder, syncTheme,
    highlightProduct, scrollTo, navigateTo,
    syncSettings, syncFlashSale, sendNotification,
    requestStatus,
  };
})();

// Auto-detect mode from URL
if (typeof window !== 'undefined') {
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'preview') {
    NordaSync.init('preview');
  }
  // Admin init is called explicitly from admin.html
}
