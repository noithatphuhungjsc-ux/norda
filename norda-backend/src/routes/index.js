// src/routes/index.js
// ─── Gộp tất cả routes ───────────────────────────
// Mỗi section dưới đây là 1 file riêng biệt trong thực tế.
// File này để dễ đọc & paste vào project.

'use strict';
const express  = require('express');
const { protect, restrictTo } = require('../middleware/auth');
const ctrl     = require('../controllers/index');
const { registerValidator, loginValidator, productValidator, orderValidator } = require('../middleware/validate');

// ══════ AUTH ROUTES ══════ /api/auth
const auth = express.Router();
auth.post('/register',        registerValidator, ctrl.auth.register);
auth.post('/login',           loginValidator, ctrl.auth.login);
auth.post('/refresh',         ctrl.auth.refresh);
auth.post('/logout',          protect, ctrl.auth.logout);
auth.get ('/me',              protect, ctrl.auth.getMe);
auth.put ('/me',              protect, ctrl.auth.updateMe);
auth.put ('/change-password', protect, ctrl.auth.changePassword);
auth.post('/forgot-password', ctrl.auth.forgotPassword);
auth.put ('/reset-password/:token', ctrl.auth.resetPassword);
module.exports.auth = auth;

// ══════ PRODUCT ROUTES ══════ /api/products
const products = express.Router();
products.get ('/',               ctrl.products.list);
products.get ('/search',         ctrl.products.search);
products.get ('/featured',       ctrl.products.featured);
products.get ('/on-sale',        ctrl.products.onSale);
products.get ('/new-arrivals',   ctrl.products.newArrivals);
products.get ('/:id',            ctrl.products.getOne);
products.post('/',               protect, restrictTo('admin','staff'), productValidator, ctrl.products.create);
products.put ('/:id',            protect, restrictTo('admin','staff'), productValidator, ctrl.products.update);
products.delete('/:id',          protect, restrictTo('admin'),         ctrl.products.remove);
products.patch('/:id/stock',     protect, restrictTo('admin','staff'), ctrl.products.updateStock);
module.exports.products = products;

// ══════ CATEGORY ROUTES ══════ /api/categories
const categories = express.Router();
categories.get ('/',     ctrl.categories.list);
categories.get ('/:slug',ctrl.categories.getOne);
categories.post('/',     protect, restrictTo('admin'), ctrl.categories.create);
categories.put ('/:id',  protect, restrictTo('admin'), ctrl.categories.update);
categories.delete('/:id',protect, restrictTo('admin'), ctrl.categories.remove);
module.exports.categories = categories;

// ══════ ORDER ROUTES ══════ /api/orders
const orders = express.Router();
orders.post('/',                          orderValidator, ctrl.orders.create);        // public (guest + user)
orders.get ('/',      protect, restrictTo('admin','staff'), ctrl.orders.list);
orders.get ('/my',    protect,            ctrl.orders.myOrders);
orders.get ('/:id',   protect,            ctrl.orders.getOne);
orders.patch('/:id/status', protect, restrictTo('admin','staff'), ctrl.orders.updateStatus);
orders.patch('/:id/cancel', protect,      ctrl.orders.cancel);
orders.patch('/:id/tracking', protect, restrictTo('admin','staff'), ctrl.orders.addTracking);
module.exports.orders = orders;

// ══════ USER ROUTES ══════ /api/users
const users = express.Router();
users.get ('/',      protect, restrictTo('admin'), ctrl.users.list);
users.get ('/:id',   protect, restrictTo('admin'), ctrl.users.getOne);
users.put ('/:id',   protect, restrictTo('admin'), ctrl.users.update);
users.delete('/:id', protect, restrictTo('admin'), ctrl.users.remove);
users.patch('/:id/tier', protect, restrictTo('admin'), ctrl.users.updateTier);
module.exports.users = users;

// ══════ CART ROUTES ══════ /api/cart
const cart = express.Router();
cart.get ('/',           protect, ctrl.cart.get);
cart.post('/add',        protect, ctrl.cart.add);
cart.put ('/update',     protect, ctrl.cart.update);
cart.delete('/:productId', protect, ctrl.cart.remove);
cart.delete('/',         protect, ctrl.cart.clear);
module.exports.cart = cart;

// ══════ UPLOAD ROUTES ══════ /api/upload
const upload = express.Router();
const multer = require('multer');
const m      = multer({ dest: 'uploads/tmp/', limits: { fileSize: 10 * 1024 * 1024 } });
upload.post('/product',   protect, restrictTo('admin','staff'), m.array('images', 8), ctrl.upload.productImages);
upload.delete('/:publicId', protect, restrictTo('admin','staff'), ctrl.upload.remove);
module.exports.upload = upload;

// ══════ PAYMENT ROUTES ══════ /api/payment
const payment = express.Router();
payment.post('/vnpay/create',   protect, ctrl.payment.vnpayCreate);
payment.get ('/vnpay/callback', ctrl.payment.vnpayCallback);
payment.post('/vnpay/ipn',      ctrl.payment.vnpayIPN);
module.exports.payment = payment;

// ══════ AI ROUTES ══════ /api/ai
const ai = express.Router();
ai.post('/chat',            ctrl.ai.chat);             // Chatbot bán hàng
ai.post('/analyze-product', protect, restrictTo('admin','staff'), ctrl.ai.analyzeProduct);  // AI nhập SP
ai.post('/seo',             protect, restrictTo('admin','staff'), ctrl.ai.seoAnalysis);     // AI SEO
ai.post('/analytics',       protect, restrictTo('admin'),         ctrl.ai.analytics);       // AI phân tích KD
ai.post('/write-content',   protect, restrictTo('admin','staff'), ctrl.ai.writeContent);    // AI viết nội dung
ai.post('/suggest-price',   protect, restrictTo('admin','staff'), ctrl.ai.suggestPrice);    // AI gợi ý giá
// NORDA AI orchestrator — tạo sản phẩm tự động + auto-publish
ai.post('/norda-create',    protect, restrictTo('admin','staff'), ctrl.ai.nordaCreate);
ai.post('/image-callback',  ctrl.ai.imageCallback);   // image service callback (auth qua IMAGE_SERVICE_TOKEN)
ai.post('/approve/:slug',   protect, restrictTo('admin','staff'), ctrl.ai.approveProduct);
ai.post('/test-key',        ctrl.ai.testKey);          // test Anthropic key (header X-Anthropic-Key)
// Vision: upload ảnh thật → AI sinh content + lưu folder + DB
const visionUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 4 } });
ai.post('/vision-create',   protect, restrictTo('admin','staff'), visionUpload.array('images', 4), ctrl.ai.visionCreate);
// Library — xem các folder sản phẩm AI đã tạo
ai.get ('/library',           ctrl.ai.libraryList);
ai.get ('/library/:slug',     ctrl.ai.libraryGet);
ai.post('/open-folder/:slug', ctrl.ai.openFolder);     // mở trong File Explorer (chỉ dev)
ai.post('/sync-folders',      ctrl.ai.syncFolders);    // đồng bộ folder → MongoDB
ai.get ('/brand-config',      ctrl.ai.brandConfigGet);
ai.put ('/brand-config/:category', protect, restrictTo('admin','staff'), ctrl.ai.brandConfigUpdate);
module.exports.ai = ai;

// ══════ DASHBOARD ROUTES ══════ /api/dashboard
const dashboard = express.Router();
dashboard.get('/stats',        protect, restrictTo('admin','staff'), ctrl.dashboard.stats);
dashboard.get('/revenue',      protect, restrictTo('admin','staff'), ctrl.dashboard.revenue);
dashboard.get('/top-products', protect, restrictTo('admin','staff'), ctrl.dashboard.topProducts);
dashboard.get('/recent-orders',protect, restrictTo('admin','staff'), ctrl.dashboard.recentOrders);
dashboard.get('/low-stock',    protect, restrictTo('admin','staff'), ctrl.dashboard.lowStock);
module.exports.dashboard = dashboard;

// ══════ REVIEW ROUTES ══════ /api/reviews
const reviews = express.Router();
reviews.get ('/product/:productId', ctrl.reviews.forProduct);
reviews.post('/',                   protect, ctrl.reviews.create);
reviews.delete('/:id',              protect, ctrl.reviews.remove);
reviews.patch('/:id/helpful',       protect, ctrl.reviews.markHelpful);
module.exports.reviews = reviews;

// ══════ COUPON ROUTES ══════ /api/coupons
const coupons = express.Router();
coupons.post('/validate',  ctrl.coupons.validate);
coupons.get ('/',          protect, restrictTo('admin'), ctrl.coupons.list);
coupons.post('/',          protect, restrictTo('admin'), ctrl.coupons.create);
coupons.put ('/:id',       protect, restrictTo('admin'), ctrl.coupons.update);
coupons.delete('/:id',     protect, restrictTo('admin'), ctrl.coupons.remove);
module.exports.coupons = coupons;
