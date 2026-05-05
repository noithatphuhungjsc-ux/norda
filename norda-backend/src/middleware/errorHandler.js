// src/middleware/errorHandler.js
'use strict';
const logger = require('../utils/logger');

const handleCastError    = e => ({ statusCode: 400, message: `Giá trị không hợp lệ: ${e.path}` });
const handleDuplicate    = e => ({ statusCode: 400, message: `Giá trị đã tồn tại: ${Object.keys(e.keyValue).join(', ')}` });
const handleValidation   = e => ({ statusCode: 400, message: Object.values(e.errors).map(v => v.message).join('. ') });
const handleJWTExpired   = ()  => ({ statusCode: 401, message: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.' });
const handleJWTInvalid   = ()  => ({ statusCode: 401, message: 'Token không hợp lệ. Vui lòng đăng nhập lại.' });

module.exports = (err, req, res, next) => {
  let { statusCode = 500, message = 'Lỗi máy chủ nội bộ' } = err;

  if (err.name === 'CastError')          ({ statusCode, message } = handleCastError(err));
  if (err.code  === 11000)               ({ statusCode, message } = handleDuplicate(err));
  if (err.name === 'ValidationError')    ({ statusCode, message } = handleValidation(err));
  if (err.name === 'TokenExpiredError')  ({ statusCode, message } = handleJWTExpired());
  if (err.name === 'JsonWebTokenError')  ({ statusCode, message } = handleJWTInvalid());

  if (statusCode >= 500)
    logger.error(`[${statusCode}] ${req.method} ${req.originalUrl} — ${err.stack || err.message}`);

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
