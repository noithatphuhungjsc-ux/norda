// src/app.js — Express Application Setup
'use strict';

const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const compression = require('compression');
const rateLimit   = require('express-rate-limit');
const path        = require('path');

const errorHandler = require('./middleware/errorHandler');
const notFound     = require('./middleware/notFound');

// ─── Routes ───────────────────────────────────────
const authRoutes      = require('./routes/auth');
const productRoutes   = require('./routes/products');
const categoryRoutes  = require('./routes/categories');
const orderRoutes     = require('./routes/orders');
const userRoutes      = require('./routes/users');
const cartRoutes      = require('./routes/cart');
const uploadRoutes    = require('./routes/upload');
const paymentRoutes   = require('./routes/payment');
const aiRoutes        = require('./routes/ai');
const dashboardRoutes = require('./routes/dashboard');
const reviewRoutes    = require('./routes/reviews');
const couponRoutes    = require('./routes/coupons');

const app = express();

// ─── Security ─────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// ─── CORS ─────────────────────────────────────────
const whitelist = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  process.env.ADMIN_URL    || 'http://localhost:3001',
  'http://localhost:5500',  // VS Code Live Server
  'null',                    // file:// (admin mở trực tiếp)
];
const isDev = process.env.NODE_ENV !== 'production';
app.use(cors({
  origin: (origin, cb) => {
    // Cho phép: no origin (curl/postman/server-to-server), origin trong whitelist,
    // và mọi localhost/127.0.0.1 ở dev.
    if (!origin || whitelist.includes(origin)) return cb(null, true);
    if (isDev && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return cb(null, true);
    cb(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-Anthropic-Key','X-OpenAI-Key','X-AI-Engine','X-Image-Service-Url','X-Image-Service-Token'],
}));

// ─── Rate Limiting ────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 phút
  max: 300,
  message: { success: false, message: 'Quá nhiều request. Vui lòng thử lại sau.' },
  standardHeaders: true,
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau 15 phút.' },
});
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,          // 1 phút
  max: 20,
  message: { success: false, message: 'Quá nhiều AI requests. Chờ 1 phút.' },
});

app.use('/api/', apiLimiter);

// ─── Body Parsing ─────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Logging ──────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ─── Static Files ─────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Serve frontend (norda-project) ngay từ backend → 1 URL duy nhất
const FRONTEND_DIR = process.env.FRONTEND_DIR || path.join(__dirname, '../../norda-project');
app.use(express.static(FRONTEND_DIR, { index: 'index.html', extensions: ['html'] }));

// ─── Health Check ─────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
    version: require('../package.json').version,
  });
});

// ─── API Routes ───────────────────────────────────
app.use('/api/auth',       authLimiter, authRoutes);
app.use('/api/products',   productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders',     orderRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/cart',       cartRoutes);
app.use('/api/upload',     uploadRoutes);
app.use('/api/payment',    paymentRoutes);
app.use('/api/ai',         aiLimiter, aiRoutes);
app.use('/api/dashboard',  dashboardRoutes);
app.use('/api/reviews',    reviewRoutes);
app.use('/api/coupons',    couponRoutes);

// ─── API Docs (simple) ────────────────────────────
app.get('/api/docs', (req, res) => {
  res.json({
    name: 'NORDA Interior API',
    version: '1.0.0',
    endpoints: {
      auth:       ['POST /api/auth/register', 'POST /api/auth/login', 'POST /api/auth/refresh', 'GET /api/auth/me', 'POST /api/auth/logout'],
      products:   ['GET /api/products', 'GET /api/products/:id', 'POST /api/products', 'PUT /api/products/:id', 'DELETE /api/products/:id'],
      categories: ['GET /api/categories', 'POST /api/categories', 'PUT /api/categories/:id'],
      orders:     ['GET /api/orders', 'POST /api/orders', 'GET /api/orders/:id', 'PATCH /api/orders/:id/status'],
      cart:       ['GET /api/cart', 'POST /api/cart/add', 'PUT /api/cart/update', 'DELETE /api/cart/:productId'],
      upload:     ['POST /api/upload/product', 'DELETE /api/upload/:publicId'],
      ai:         ['POST /api/ai/chat', 'POST /api/ai/analyze-product', 'POST /api/ai/seo', 'POST /api/ai/analytics'],
      dashboard:  ['GET /api/dashboard/stats', 'GET /api/dashboard/revenue', 'GET /api/dashboard/top-products'],
      reviews:    ['GET /api/reviews/product/:productId', 'POST /api/reviews', 'DELETE /api/reviews/:id'],
      coupons:    ['POST /api/coupons/validate', 'GET /api/coupons', 'POST /api/coupons'],
      payment:    ['POST /api/payment/vnpay/create', 'GET /api/payment/vnpay/callback'],
    },
  });
});

// ─── Error Handlers ───────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
