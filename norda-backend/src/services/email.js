// src/services/email.js — Email Service (Nodemailer)
'use strict';

const nodemailer = require('nodemailer');
const logger     = require('../utils/logger');

// ─── Create transporter ───────────────────────────────
const createTransporter = () =>
  nodemailer.createTransport({
    host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
    port:   +process.env.SMTP_PORT  || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

const FROM = process.env.EMAIL_FROM || 'NORDA Interior <no-reply@norda.vn>';
const fmt  = n => new Intl.NumberFormat('vi-VN').format(n) + '₫';

// ─── Base HTML wrapper ────────────────────────────────
const htmlWrap = (content) => `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; background: #F8F7F4; color: #1A1A18; }
  .wrap  { max-width: 600px; margin: 32px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,.08); }
  .head  { background: #1A1A18; padding: 28px 32px; }
  .logo  { font-size: 24px; font-weight: 700; color: #fff; letter-spacing: 1px; }
  .logo span { color: #C17D3C; }
  .body  { padding: 32px; }
  .foot  { background: #F5F0E8; padding: 20px 32px; text-align: center; font-size: 12px; color: #8A8782; }
  h2     { font-size: 20px; margin-bottom: 16px; }
  p      { font-size: 14px; line-height: 1.7; color: #4A4844; margin-bottom: 12px; }
  .order-box { background: #F8F7F4; border-radius: 6px; padding: 20px; margin: 20px 0; }
  .order-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #E8E6E1; font-size: 13px; }
  .order-row:last-child { border-bottom: none; font-weight: 700; font-size: 15px; color: #C17D3C; }
  .status-badge { display: inline-block; padding: 4px 12px; border-radius: 99px; font-size: 12px; font-weight: 700; }
  .badge-pending    { background: #FEF3C7; color: #D97706; }
  .badge-processing { background: #EFF6FF; color: #2563EB; }
  .badge-shipped    { background: #F5F3FF; color: #7C3AED; }
  .badge-done       { background: #ECFDF5; color: #059669; }
  .btn { display: inline-block; padding: 13px 28px; background: #C17D3C; color: #fff; border-radius: 6px; text-decoration: none; font-size: 14px; font-weight: 600; margin: 16px 0; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  th    { background: #F8F7F4; padding: 10px 12px; text-align: left; font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; color: #8A8782; }
  td    { padding: 12px; border-bottom: 1px solid #E8E6E1; font-size: 13px; vertical-align: middle; }
  .divider { border: none; border-top: 1px solid #E8E6E1; margin: 24px 0; }
</style>
</head>
<body>
<div class="wrap">
  <div class="head"><div class="logo">NORDA<span>.</span></div></div>
  <div class="body">${content}</div>
  <div class="foot">
    <p>© 2025 NORDA Interior · 120 Lê Lợi, Hải Phòng · 1800 6868</p>
    <p style="margin-top:6px">Đây là email tự động, vui lòng không trả lời trực tiếp.</p>
  </div>
</div>
</body>
</html>`;

// ─── Send helper ─────────────────────────────────────
const sendMail = async ({ to, subject, html, text }) => {
  if (!process.env.SMTP_USER) {
    logger.warn(`[Email] SMTP chưa cấu hình — Bỏ qua gửi email tới ${to}: ${subject}`);
    return { skipped: true };
  }
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({ from: FROM, to, subject, html, text });
    logger.info(`[Email] Sent to ${to}: ${subject} (${info.messageId})`);
    return info;
  } catch (err) {
    logger.error(`[Email] Failed to ${to}: ${err.message}`);
    throw err;
  }
};

// ══════════════════════════════════════════════════════
//  EMAIL TEMPLATES
// ══════════════════════════════════════════════════════

/**
 * Xác nhận đơn hàng mới
 */
exports.sendOrderConfirmation = async (order, user) => {
  const itemRows = order.items.map(item => `
    <tr>
      <td>${item.name}</td>
      <td style="text-align:center">${item.qty}</td>
      <td style="text-align:right">${fmt(item.price)}</td>
      <td style="text-align:right;font-weight:600">${fmt(item.total)}</td>
    </tr>`).join('');

  const html = htmlWrap(`
    <h2>🎉 Đặt hàng thành công!</h2>
    <p>Xin chào <strong>${user?.name || order.shippingAddress.fullname}</strong>,</p>
    <p>Chúng tôi đã nhận được đơn hàng của bạn và đang xử lý. Bạn sẽ nhận được thông báo khi đơn hàng được xác nhận.</p>

    <div class="order-box">
      <div class="order-row"><span>Mã đơn hàng</span><span style="font-weight:700">${order.orderCode}</span></div>
      <div class="order-row"><span>Trạng thái</span><span class="status-badge badge-pending">Chờ xử lý</span></div>
      <div class="order-row"><span>Phương thức TT</span><span>${{ cod:'Tiền mặt (COD)', bank_transfer:'Chuyển khoản', vnpay:'VNPay', momo:'MoMo' }[order.paymentMethod] || order.paymentMethod}</span></div>
    </div>

    <table>
      <thead><tr><th>Sản phẩm</th><th style="text-align:center">SL</th><th style="text-align:right">Đơn giá</th><th style="text-align:right">Thành tiền</th></tr></thead>
      <tbody>${itemRows}</tbody>
    </table>

    <div class="order-box">
      <div class="order-row"><span>Tạm tính</span><span>${fmt(order.subtotal)}</span></div>
      ${order.discount > 0 ? `<div class="order-row"><span>Giảm giá (${order.couponCode})</span><span style="color:#059669">-${fmt(order.discount)}</span></div>` : ''}
      <div class="order-row"><span>Phí vận chuyển</span><span>${order.shippingFee === 0 ? '🚚 Miễn phí' : fmt(order.shippingFee)}</span></div>
      <div class="order-row"><span>TỔNG CỘNG</span><span>${fmt(order.total)}</span></div>
    </div>

    <hr class="divider">
    <p><strong>Địa chỉ giao hàng:</strong><br>
    ${order.shippingAddress.fullname} · ${order.shippingAddress.phone}<br>
    ${order.shippingAddress.address}, ${order.shippingAddress.district ? order.shippingAddress.district + ', ' : ''}${order.shippingAddress.city}</p>
    ${order.isInstallRequired ? '<p>🔧 <strong>Yêu cầu lắp đặt:</strong> Đội kỹ thuật sẽ liên hệ để sắp xếp lịch lắp đặt miễn phí.</p>' : ''}

    <p style="margin-top:20px">Mọi thắc mắc vui lòng liên hệ hotline <strong>1800 6868</strong> hoặc email <a href="mailto:hello@norda.vn">hello@norda.vn</a>.</p>
    <a href="${process.env.FRONTEND_URL}/orders/${order.orderCode}" class="btn">Theo dõi đơn hàng →</a>
  `);

  return sendMail({
    to:      user?.email || order.guestInfo?.email,
    subject: `[NORDA] Đặt hàng thành công #${order.orderCode}`,
    html,
    text: `Đơn hàng ${order.orderCode} đã đặt thành công. Tổng: ${fmt(order.total)}.`,
  });
};

/**
 * Cập nhật trạng thái đơn hàng
 */
exports.sendOrderStatusUpdate = async (order, user) => {
  const statusMap = {
    confirmed:  { label: 'Đã xác nhận',   badgeClass: 'badge-processing', icon: '✅', msg: 'Đơn hàng của bạn đã được xác nhận và đang được chuẩn bị.' },
    processing: { label: 'Đang xử lý',    badgeClass: 'badge-processing', icon: '⚙️', msg: 'Chúng tôi đang đóng gói sản phẩm của bạn.' },
    shipped:    { label: 'Đang giao hàng', badgeClass: 'badge-shipped',    icon: '🚚', msg: `Đơn hàng đang trên đường giao đến bạn.${order.trackingCode ? ` Mã vận đơn: <strong>${order.trackingCode}</strong> (${order.carrier})` : ''}` },
    done:       { label: 'Đã giao hàng',  badgeClass: 'badge-done',       icon: '🎉', msg: 'Đơn hàng đã được giao thành công. Cảm ơn bạn đã tin tưởng NORDA!' },
  };
  const s = statusMap[order.status] || { label: order.status, badgeClass: 'badge-pending', icon: '📦', msg: 'Trạng thái đơn hàng đã được cập nhật.' };

  const html = htmlWrap(`
    <h2>${s.icon} Cập nhật đơn hàng #${order.orderCode}</h2>
    <p>Xin chào <strong>${user?.name || order.shippingAddress.fullname}</strong>,</p>
    <div class="order-box">
      <div class="order-row"><span>Mã đơn hàng</span><span style="font-weight:700">${order.orderCode}</span></div>
      <div class="order-row"><span>Trạng thái mới</span><span class="status-badge ${s.badgeClass}">${s.label}</span></div>
    </div>
    <p>${s.msg}</p>
    ${order.status === 'done' ? `<p>Hãy để lại đánh giá giúp chúng tôi phục vụ tốt hơn nhé! 🙏</p>` : ''}
    <a href="${process.env.FRONTEND_URL}/orders/${order.orderCode}" class="btn">Xem chi tiết đơn hàng →</a>
  `);

  const email = user?.email || order.guestInfo?.email;
  if (!email) return;
  return sendMail({
    to: email,
    subject: `[NORDA] Đơn hàng #${order.orderCode} — ${s.label}`,
    html,
    text: `Đơn hàng ${order.orderCode}: ${s.label}. ${s.msg}`,
  });
};

/**
 * Đặt lại mật khẩu
 */
exports.sendPasswordReset = async (user, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  const html = htmlWrap(`
    <h2>🔐 Đặt lại mật khẩu</h2>
    <p>Xin chào <strong>${user.name}</strong>,</p>
    <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấn vào nút bên dưới để tiếp tục:</p>
    <a href="${resetUrl}" class="btn">Đặt lại mật khẩu →</a>
    <p style="font-size:12px;color:#8A8782;margin-top:16px">
      Link này sẽ hết hạn sau <strong>30 phút</strong>.<br>
      Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.
    </p>
  `);
  return sendMail({
    to: user.email,
    subject: '[NORDA] Đặt lại mật khẩu',
    html,
    text: `Link đặt lại mật khẩu (hết hạn sau 30 phút): ${resetUrl}`,
  });
};

/**
 * Chào mừng khách hàng mới
 */
exports.sendWelcome = async (user) => {
  const html = htmlWrap(`
    <h2>🎉 Chào mừng đến với NORDA!</h2>
    <p>Xin chào <strong>${user.name}</strong>,</p>
    <p>Cảm ơn bạn đã đăng ký tài khoản tại NORDA Interior — thương hiệu nội thất văn phòng cao cấp hàng đầu Việt Nam.</p>
    <div class="order-box">
      <p style="margin:0;font-weight:600;color:#C17D3C;font-size:15px">🎁 Ưu đãi dành riêng cho bạn:</p>
      <p style="margin:8px 0 0">Dùng mã <strong>NEWCUS</strong> để giảm ngay <strong>500.000₫</strong> cho đơn hàng đầu tiên!</p>
    </div>
    <a href="${process.env.FRONTEND_URL}/products" class="btn">Khám phá sản phẩm →</a>
    <p>Nếu cần hỗ trợ, đừng ngần ngại liên hệ <strong>1800 6868</strong> (miễn phí) hoặc chat với AI của chúng tôi trên website.</p>
  `);
  return sendMail({
    to: user.email,
    subject: `[NORDA] Chào mừng ${user.name}! 🎉`,
    html,
    text: `Chào mừng ${user.name} đến với NORDA! Dùng mã NEWCUS giảm 500.000đ đơn đầu tiên.`,
  });
};

/**
 * Thông báo tồn kho thấp (gửi admin)
 */
exports.sendLowStockAlert = async (products) => {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER;
  if (!adminEmail) return;

  const rows = products.map(p =>
    `<tr><td>${p.name}</td><td style="text-align:center;color:#D97706;font-weight:700">${p.stock}</td><td style="text-align:center">${p.minStock}</td></tr>`
  ).join('');

  const html = htmlWrap(`
    <h2>⚠️ Cảnh báo tồn kho thấp</h2>
    <p>Các sản phẩm sau đang ở mức tồn kho thấp hơn ngưỡng cảnh báo:</p>
    <table>
      <thead><tr><th>Sản phẩm</th><th style="text-align:center">Tồn kho</th><th style="text-align:center">Ngưỡng</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <a href="${process.env.ADMIN_URL}/inventory" class="btn">Quản lý kho →</a>
  `);

  return sendMail({
    to: adminEmail,
    subject: `[NORDA Admin] ⚠️ ${products.length} sản phẩm tồn kho thấp`,
    html,
    text: `${products.length} sản phẩm tồn kho thấp: ${products.map(p => `${p.name} (${p.stock})`).join(', ')}`,
  });
};

exports.sendMail = sendMail;
