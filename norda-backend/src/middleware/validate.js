// src/middleware/validate.js
'use strict';
const { validationResult, body } = require('express-validator');

const validate = (validations) => async (req, res, next) => {
  await Promise.all(validations.map(v => v.run(req)));
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  return res.status(400).json({
    success: false,
    message: 'Dữ liệu không hợp lệ',
    errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
  });
};

exports.registerValidator = validate([
  body('name').notEmpty().withMessage('Tên không được để trống').trim(),
  body('email').isEmail().withMessage('Email không hợp lệ').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Mật khẩu tối thiểu 6 ký tự'),
]);

exports.loginValidator = validate([
  body('email').isEmail().withMessage('Email không hợp lệ'),
  body('password').notEmpty().withMessage('Mật khẩu không được để trống'),
]);

exports.productValidator = validate([
  body('name').notEmpty().withMessage('Tên sản phẩm bắt buộc').trim(),
  body('price').isFloat({ min: 0 }).withMessage('Giá không hợp lệ'),
  body('category').notEmpty().withMessage('Danh mục bắt buộc'),
  body('stock').isInt({ min: 0 }).withMessage('Tồn kho không hợp lệ'),
]);

exports.orderValidator = validate([
  body('items').isArray({ min: 1 }).withMessage('Đơn hàng cần ít nhất 1 sản phẩm'),
  body('shippingAddress.fullname').notEmpty().withMessage('Tên người nhận bắt buộc'),
  body('shippingAddress.phone').notEmpty().withMessage('Số điện thoại bắt buộc'),
  body('shippingAddress.address').notEmpty().withMessage('Địa chỉ bắt buộc'),
  body('shippingAddress.city').notEmpty().withMessage('Thành phố bắt buộc'),
  body('paymentMethod').isIn(['cod','bank_transfer','vnpay','momo','credit_card'])
    .withMessage('Phương thức thanh toán không hợp lệ'),
]);
