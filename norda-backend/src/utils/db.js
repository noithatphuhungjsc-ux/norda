// src/utils/db.js
'use strict';
const mongoose = require('mongoose');
const logger   = require('./logger');

module.exports = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI chưa được cấu hình trong .env');

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  logger.info(`MongoDB connected: ${mongoose.connection.host}`);

  mongoose.connection.on('error',       err => logger.error('MongoDB error:', err.message));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
};
