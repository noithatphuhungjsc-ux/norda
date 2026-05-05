// src/middleware/auth.js
'use strict';
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

exports.protect = catchAsync(async (req, res, next) => {
  // DEMO_MODE: bỏ qua auth, gắn user giả
  if (process.env.DEMO_MODE === 'true') {
    req.user = { id: 'demo-admin', role: 'admin', name: 'Demo Admin' };
    return next();
  }
  let token;
  if (req.headers.authorization?.startsWith('Bearer '))
    token = req.headers.authorization.split(' ')[1];
  if (!token) throw new AppError('Vui lòng đăng nhập để tiếp tục', 401);
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id);
  if (!user) throw new AppError('Tài khoản không tồn tại', 401);
  if (!user.isActive) throw new AppError('Tài khoản đã bị khóa', 403);
  req.user = user;
  next();
});

exports.restrictTo = (...roles) => (req, res, next) => {
  if (process.env.DEMO_MODE === 'true') return next();
  if (!roles.includes(req.user.role))
    return next(new AppError('Không có quyền thực hiện thao tác này', 403));
  next();
};

exports.optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    }
  } catch (_) {}
  next();
};
