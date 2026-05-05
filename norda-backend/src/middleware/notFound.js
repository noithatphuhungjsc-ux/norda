// src/middleware/notFound.js
'use strict';
module.exports = (req, res) =>
  res.status(404).json({
    success: false,
    message: `Route không tồn tại: ${req.method} ${req.originalUrl}`,
  });
