// src/server.js — NORDA Backend Entry Point
'use strict';

require('dotenv').config();
const app    = require('./app');
const connectDB = require('./utils/db');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

// DEMO_MODE=true → bypass auth (không cần đăng nhập). DB vẫn kết nối nếu có MONGO_URI.
const DEMO_MODE = process.env.DEMO_MODE === 'true';
const HAS_MONGO = !!process.env.MONGO_URI;

const startServer = () => {
  const server = app.listen(PORT, () => {
    logger.info(`🚀 NORDA API running on port ${PORT} [${process.env.NODE_ENV}]`);
    if (DEMO_MODE) logger.warn('⚠️  DEMO_MODE bật — auth bypass (admin không cần đăng nhập)');
    if (!HAS_MONGO) logger.warn('⚠️  MONGO_URI trống — sản phẩm chỉ lưu folder, không lưu DB');
    logger.info(`📖 Docs: http://localhost:${PORT}/api/docs`);
  });
  return server;
};

// Connect MongoDB nếu có URI, không chặn server nếu Atlas tạm down
const startup = HAS_MONGO
  ? connectDB().catch(err => {
      logger.error(`MongoDB connect failed: ${err.message}`);
      logger.warn('Tiếp tục chạy không có DB — sản phẩm chỉ lưu folder');
      return null;
    })
  : Promise.resolve(null);

startup.then(async () => {
  // Auto-sync các folder đã có sẵn vào DB (idempotent — bỏ qua nếu slug đã tồn tại)
  if (HAS_MONGO) {
    try {
      const { syncFoldersToDB } = require('./ai/orchestrator');
      const result = await syncFoldersToDB();
      if (result.synced) logger.info(`✓ Auto-sync: ${result.synced} folder → MongoDB`);
    } catch (err) {
      logger.warn(`Auto-sync skipped: ${err.message}`);
    }
  }

  // Khởi động folder watcher — drop ảnh vào uploads/products/<folder>/ tự kích hoạt Vision
  try {
    const watcher = require('./ai/folder-watcher');
    watcher.start();
  } catch (err) {
    logger.warn(`Folder watcher not started: ${err.message}`);
  }

  const server = startServer();

  // Graceful shutdown
  const shutdown = (signal) => {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
  process.on('unhandledRejection', (err) => {
    logger.error('Unhandled Rejection:', err.message);
    shutdown('unhandledRejection');
  });
});
