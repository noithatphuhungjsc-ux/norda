// src/controllers/index.js — All Controllers
'use strict';

const jwt        = require('jsonwebtoken');
const crypto     = require('crypto');
const Anthropic  = require('@anthropic-ai/sdk');
const { User, Category, Product, Review, Coupon, Order, Cart, ChatLog } = require('../models');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/AppError');
const logger     = require('../utils/logger');
const email      = require('../services/email');

const signToken = (id, secret, expire) =>
  jwt.sign({ id }, secret, { expiresIn: expire });

const sendTokens = (user, statusCode, res) => {
  const access  = signToken(user._id, process.env.JWT_SECRET, process.env.JWT_EXPIRE || '7d');
  const refresh = signToken(user._id, process.env.JWT_REFRESH_SECRET, process.env.JWT_REFRESH_EXPIRE || '30d');
  user.refreshToken = refresh;
  user.save({ validateBeforeSave: false });
  user.password = undefined;
  res.status(statusCode).json({ success: true, access, refresh, user });
};

// ════════════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════════════
exports.auth = {

  register: catchAsync(async (req, res) => {
    const { name, email, password, phone } = req.body;
    if (await User.findOne({ email }))
      throw new AppError('Email đã tồn tại', 400);
    const user = await User.create({ name, email, password, phone });
    // Gửi email chào mừng (không chặn response nếu lỗi)
    email.sendWelcome(user).catch(err => logger.warn('Welcome email failed:', err.message));
    sendTokens(user, 201, res);
  }),

  login: catchAsync(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError('Vui lòng nhập email và mật khẩu', 400);
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      throw new AppError('Email hoặc mật khẩu không đúng', 401);
    if (!user.isActive) throw new AppError('Tài khoản đã bị khóa', 403);
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    sendTokens(user, 200, res);
  }),

  refresh: catchAsync(async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError('Thiếu refresh token', 401);
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken)
      throw new AppError('Refresh token không hợp lệ', 401);
    sendTokens(user, 200, res);
  }),

  logout: catchAsync(async (req, res) => {
    await User.findByIdAndUpdate(req.user.id, { refreshToken: null });
    res.json({ success: true, message: 'Đăng xuất thành công' });
  }),

  getMe: catchAsync(async (req, res) => {
    const user = await User.findById(req.user.id);
    res.json({ success: true, user });
  }),

  updateMe: catchAsync(async (req, res) => {
    const { name, phone, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id, { name, phone, avatar }, { new: true, runValidators: true }
    );
    res.json({ success: true, user });
  }),

  changePassword: catchAsync(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.comparePassword(currentPassword)))
      throw new AppError('Mật khẩu hiện tại không đúng', 401);
    user.password = newPassword;
    await user.save();
    sendTokens(user, 200, res);
  }),

  forgotPassword: catchAsync(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.json({ success: true, message: 'Nếu email tồn tại, bạn sẽ nhận được hướng dẫn.' });
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken  = crypto.createHash('sha256').update(token).digest('hex');
    user.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 phút
    await user.save({ validateBeforeSave: false });
    // Gửi email reset
    email.sendPasswordReset(user, token).catch(err => logger.warn('Reset email failed:', err.message));
    logger.info(`Password reset requested for ${user.email}`);
    res.json({ success: true, message: 'Email đặt lại mật khẩu đã được gửi.' });
  }),

  resetPassword: catchAsync(async (req, res) => {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken:  hashed,
      resetPasswordExpire: { $gt: Date.now() },
    });
    if (!user) throw new AppError('Token không hợp lệ hoặc đã hết hạn', 400);
    user.password = req.body.password;
    user.resetPasswordToken  = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    sendTokens(user, 200, res);
  }),
};

// ════════════════════════════════════════════════
//  PRODUCTS
// ════════════════════════════════════════════════
exports.products = {

  list: catchAsync(async (req, res) => {
    const {
      page = 1, cat, minPrice, maxPrice,
      sort = '-createdAt', badge, status = 'active', brand,
    } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 12, 100);

    const filter = { status };
    if (cat)      filter.category = cat;
    if (badge)    filter.badge    = badge;
    if (brand)    filter.brand    = new RegExp(brand, 'i');
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = +minPrice;
      if (maxPrice) filter.price.$lte = +maxPrice;
    }

    const skip  = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find(filter)
        .select('-costPrice')
        .populate('category', 'name slug')
        .sort(sort)
        .skip(skip)
        .limit(+limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      total, page: +page, pages: Math.ceil(total / limit), limit: +limit,
      products,
    });
  }),

  search: catchAsync(async (req, res) => {
    const { q, page = 1, limit = 12 } = req.query;
    if (!q?.trim()) throw new AppError('Thiếu từ khóa tìm kiếm', 400);
    const filter = { $text: { $search: q }, status: 'active' };
    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find(filter, { score: { $meta: 'textScore' } })
        .select('-costPrice')
        .populate('category', 'name slug')
        .sort({ score: { $meta: 'textScore' } })
        .skip(skip).limit(+limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, total, page: +page, pages: Math.ceil(total / limit), products });
  }),

  featured:    catchAsync(async (req, res) => {
    const products = await Product.find({ isFeatured: true, status: 'active' })
      .select('-costPrice').populate('category','name slug').limit(8).lean();
    res.json({ success: true, products });
  }),

  onSale:      catchAsync(async (req, res) => {
    const products = await Product.find({ oldPrice: { $ne: null }, status: 'active' })
      .select('-costPrice').populate('category','name slug').sort('-soldCount').limit(12).lean();
    res.json({ success: true, products });
  }),

  newArrivals: catchAsync(async (req, res) => {
    const products = await Product.find({ badge: 'new', status: 'active' })
      .select('-costPrice').populate('category','name slug').sort('-createdAt').limit(10).lean();
    res.json({ success: true, products });
  }),

  getOne: catchAsync(async (req, res) => {
    const product = await Product.findOne({
      $or: [
        { _id: req.params.id.match(/^[0-9a-fA-F]{24}$/) ? req.params.id : null },
        { slug: req.params.id },
      ],
      status: { $ne: 'hidden' },
    }).select('-costPrice').populate('category', 'name slug');
    if (!product) throw new AppError('Không tìm thấy sản phẩm', 404);
    res.json({ success: true, product });
  }),

  create: catchAsync(async (req, res) => {
    req.body.createdBy = req.user.id;
    const product = await Product.create(req.body);
    await Category.findByIdAndUpdate(req.body.category, { $inc: { productCount: 1 } });
    res.status(201).json({ success: true, product });
  }),

  update: catchAsync(async (req, res) => {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });
    if (!product) throw new AppError('Không tìm thấy sản phẩm', 404);
    res.json({ success: true, product });
  }),

  remove: catchAsync(async (req, res) => {
    const product = await Product.findByIdAndUpdate(req.params.id, { status: 'hidden' }, { new: true });
    if (!product) throw new AppError('Không tìm thấy sản phẩm', 404);
    res.json({ success: true, message: 'Đã ẩn sản phẩm' });
  }),

  updateStock: catchAsync(async (req, res) => {
    const { stock, action = 'set' } = req.body;
    const update = action === 'increment'
      ? { $inc: { stock } }
      : { stock };
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!product) throw new AppError('Không tìm thấy sản phẩm', 404);
    if (product.stock < 0) {
      product.stock = 0;
      await product.save();
    }
    res.json({ success: true, product });
  }),
};

// ════════════════════════════════════════════════
//  CATEGORIES
// ════════════════════════════════════════════════
exports.categories = {
  list: catchAsync(async (req, res) => {
    const cats = await Category.find({ isActive: true }).sort('order').lean();
    res.json({ success: true, categories: cats });
  }),
  getOne: catchAsync(async (req, res) => {
    const cat = await Category.findOne({ slug: req.params.slug, isActive: true });
    if (!cat) throw new AppError('Không tìm thấy danh mục', 404);
    res.json({ success: true, category: cat });
  }),
  create: catchAsync(async (req, res) => {
    const cat = await Category.create(req.body);
    res.status(201).json({ success: true, category: cat });
  }),
  update: catchAsync(async (req, res) => {
    const cat = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, category: cat });
  }),
  remove: catchAsync(async (req, res) => {
    await Category.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true });
  }),
};

// ════════════════════════════════════════════════
//  ORDERS
// ════════════════════════════════════════════════
exports.orders = {
  create: catchAsync(async (req, res) => {
    const { items, shippingAddress, paymentMethod, couponCode, notes, isInstallRequired } = req.body;

    // Validate items & calculate subtotal
    let subtotal = 0;
    const validItems = await Promise.all(items.map(async item => {
      const product = await Product.findById(item.productId).select('name price images stock');
      if (!product) throw new AppError(`Sản phẩm ${item.productId} không tồn tại`, 400);
      if (product.stock < item.qty) throw new AppError(`${product.name} chỉ còn ${product.stock} sản phẩm`, 400);
      const itemTotal = product.price * item.qty;
      subtotal += itemTotal;
      return {
        product: product._id, name: product.name,
        image: product.mainImage, price: product.price,
        qty: item.qty, color: item.color, size: item.size, total: itemTotal,
      };
    }));

    // Apply coupon
    let discount = 0;
    let couponDoc = null;
    if (couponCode) {
      couponDoc = await Coupon.findOne({ code: couponCode.toUpperCase() });
      if (!couponDoc) throw new AppError('Mã giảm giá không hợp lệ', 400);
      const validity = couponDoc.isValid();
      if (!validity.valid) throw new AppError(validity.msg, 400);
      if (subtotal < couponDoc.minOrderValue)
        throw new AppError(`Đơn hàng tối thiểu ${new Intl.NumberFormat('vi-VN').format(couponDoc.minOrderValue)}₫ để dùng mã này`, 400);
      discount = couponDoc.calcDiscount(subtotal);
    }

    const shippingFee = subtotal - discount >= 5_000_000 ? 0 : 50_000;
    const total = subtotal - discount + shippingFee;

    const order = await Order.create({
      user:            req.user?.id || null,
      guestInfo:       !req.user ? { name: shippingAddress.fullname, phone: shippingAddress.phone } : undefined,
      items:           validItems,
      shippingAddress, paymentMethod, notes, isInstallRequired,
      subtotal, shippingFee, discount, total,
      coupon:     couponDoc?._id,
      couponCode: couponCode?.toUpperCase(),
      statusHistory: [{ status: 'pending', note: 'Đơn hàng được tạo' }],
    });

    // Decrement stock
    await Promise.all(validItems.map(item =>
      Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.qty, soldCount: item.qty },
      })
    ));

    // Increment coupon usage
    if (couponDoc) await Coupon.findByIdAndUpdate(couponDoc._id, { $inc: { usedCount: 1 } });

    // Update user stats
    if (req.user) {
      const user = await User.findById(req.user.id);
      user.totalSpend  += total;
      user.totalOrders += 1;
      user.updateTier();
      await user.save({ validateBeforeSave: false });
    }

    await order.populate('items.product', 'name images');

    // Gửi email xác nhận đơn hàng
    const orderUser = req.user || null;
    const toEmail = orderUser?.email || order.guestInfo?.email;
    if (toEmail) {
      email.sendOrderConfirmation(order, orderUser)
        .catch(err => logger.warn('Order confirmation email failed:', err.message));
    }

    res.status(201).json({ success: true, order });
  }),

  list: catchAsync(async (req, res) => {
    const { page = 1, limit = 20, status, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) filter.$or = [
      { orderCode: new RegExp(search, 'i') },
      { 'shippingAddress.fullname': new RegExp(search, 'i') },
      { 'shippingAddress.phone': new RegExp(search, 'i') },
    ];
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
      Order.find(filter).populate('user', 'name email').sort('-createdAt').skip(skip).limit(+limit),
      Order.countDocuments(filter),
    ]);
    res.json({ success: true, total, page: +page, pages: Math.ceil(total / limit), orders });
  }),

  myOrders: catchAsync(async (req, res) => {
    const orders = await Order.find({ user: req.user.id }).sort('-createdAt').lean();
    res.json({ success: true, orders });
  }),

  getOne: catchAsync(async (req, res) => {
    const order = await Order.findOne({
      $or: [{ _id: req.params.id }, { orderCode: req.params.id }],
    }).populate('user', 'name email phone').populate('items.product', 'name images');
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);
    // If order belongs to a registered user, only that user or admin can see it
    // If it's a guest order (no user), only admin/staff can see it
    if (order.user) {
      if (order.user._id.toString() !== req.user.id && !['admin','staff'].includes(req.user.role)) {
        throw new AppError('Không có quyền xem đơn hàng này', 403);
      }
    } else {
      if (!['admin','staff'].includes(req.user.role)) {
        throw new AppError('Không có quyền xem đơn hàng này', 403);
      }
    }
    res.json({ success: true, order });
  }),

  updateStatus: catchAsync(async (req, res) => {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);
    order.status = status;
    order.statusHistory.push({ status, note, updatedBy: req.user.id });
    if (status === 'done') order.paymentStatus = 'paid';
    await order.save();

    // Gửi email thông báo trạng thái
    const orderOwner = order.user ? await User.findById(order.user).select('name email') : null;
    if (['confirmed','shipped','done'].includes(status)) {
      email.sendOrderStatusUpdate(order, orderOwner)
        .catch(err => logger.warn('Status update email failed:', err.message));
    }

    res.json({ success: true, order });
  }),

  cancel: catchAsync(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);
    if (!['pending','confirmed'].includes(order.status))
      throw new AppError('Không thể hủy đơn hàng ở trạng thái này', 400);
    if (req.user.role === 'customer' && order.user?.toString() !== req.user.id)
      throw new AppError('Không có quyền hủy đơn hàng này', 403);
    order.status = 'cancelled';
    order.cancelReason = req.body.reason;
    order.statusHistory.push({ status: 'cancelled', note: req.body.reason, updatedBy: req.user.id });
    await order.save();
    // Restore stock
    await Promise.all(order.items.map(item =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: item.qty, soldCount: -item.qty } })
    ));
    res.json({ success: true, order });
  }),

  addTracking: catchAsync(async (req, res) => {
    const { trackingCode, carrier } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id, { trackingCode, carrier, status: 'shipped',
        $push: { statusHistory: { status: 'shipped', note: `Mã vận đơn: ${trackingCode}`, updatedBy: req.user.id } }
      }, { new: true }
    );
    res.json({ success: true, order });
  }),
};

// ════════════════════════════════════════════════
//  CART
// ════════════════════════════════════════════════
exports.cart = {
  get: catchAsync(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user.id })
      .populate('items.product', 'name price images stock status');
    // Filter out hidden/out of stock items
    const validItems = cart?.items.filter(i => i.product?.status !== 'hidden') || [];
    res.json({ success: true, items: validItems, itemCount: validItems.reduce((s,i) => s + i.qty, 0) });
  }),
  add: catchAsync(async (req, res) => {
    const { productId, qty = 1, color, size } = req.body;
    const product = await Product.findById(productId);
    if (!product || product.status === 'hidden') throw new AppError('Sản phẩm không tồn tại', 404);
    if (product.stock < qty) throw new AppError(`Chỉ còn ${product.stock} sản phẩm`, 400);
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) cart = new Cart({ user: req.user.id, items: [] });
    const existing = cart.items.find(i => i.product.toString() === productId && i.color === color && i.size === size);
    if (existing) existing.qty = Math.min(existing.qty + qty, product.stock);
    else cart.items.push({ product: productId, qty, color, size });
    await cart.save();
    res.json({ success: true, message: 'Đã thêm vào giỏ hàng', itemCount: cart.itemCount });
  }),
  update: catchAsync(async (req, res) => {
    const { productId, qty, color, size } = req.body;
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) throw new AppError('Giỏ hàng trống', 404);
    const item = cart.items.find(i => i.product.toString() === productId && i.color === color && i.size === size);
    if (!item) throw new AppError('Sản phẩm không có trong giỏ', 404);
    if (qty <= 0) cart.items = cart.items.filter(i => !(i.product.toString() === productId && i.color === color && i.size === size));
    else item.qty = qty;
    await cart.save();
    res.json({ success: true });
  }),
  remove: catchAsync(async (req, res) => {
    await Cart.findOneAndUpdate({ user: req.user.id },
      { $pull: { items: { product: req.params.productId } } }
    );
    res.json({ success: true });
  }),
  clear: catchAsync(async (req, res) => {
    await Cart.findOneAndUpdate({ user: req.user.id }, { items: [] });
    res.json({ success: true });
  }),
};

// ════════════════════════════════════════════════
//  REVIEWS
// ════════════════════════════════════════════════
exports.reviews = {
  forProduct: catchAsync(async (req, res) => {
    const { page = 1, limit = 10, sort = '-createdAt', rating } = req.query;
    const filter = { product: req.params.productId, isApproved: true };
    if (rating) filter.rating = +rating;
    const skip = (page - 1) * limit;
    const [reviews, total] = await Promise.all([
      Review.find(filter).populate('user', 'name avatar').sort(sort).skip(skip).limit(+limit),
      Review.countDocuments(filter),
    ]);
    res.json({ success: true, total, page: +page, reviews });
  }),
  create: catchAsync(async (req, res) => {
    const { productId, rating, title, comment, images } = req.body;
    const review = await Review.create({
      product: productId, user: req.user.id, rating, title, comment, images,
    });
    res.status(201).json({ success: true, review });
  }),
  remove: catchAsync(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new AppError('Không tìm thấy đánh giá', 404);
    if (review.user.toString() !== req.user.id && req.user.role !== 'admin')
      throw new AppError('Không có quyền xóa đánh giá này', 403);
    await review.deleteOne();
    res.json({ success: true });
  }),
  markHelpful: catchAsync(async (req, res) => {
    await Review.findByIdAndUpdate(req.params.id, { $inc: { helpful: 1 } });
    res.json({ success: true });
  }),
};

// ════════════════════════════════════════════════
//  COUPONS
// ════════════════════════════════════════════════
exports.coupons = {
  validate: catchAsync(async (req, res) => {
    const { code, orderTotal } = req.body;
    const coupon = await Coupon.findOne({ code: code?.toUpperCase() });
    if (!coupon) throw new AppError('Mã giảm giá không hợp lệ', 404);
    const validity = coupon.isValid();
    if (!validity.valid) throw new AppError(validity.msg, 400);
    if (orderTotal && orderTotal < coupon.minOrderValue)
      throw new AppError(`Đơn hàng tối thiểu ${new Intl.NumberFormat('vi-VN').format(coupon.minOrderValue)}₫`, 400);
    const discount = orderTotal ? coupon.calcDiscount(orderTotal) : null;
    res.json({ success: true, coupon: { code: coupon.code, type: coupon.type, value: coupon.value, description: coupon.description }, discount });
  }),
  list: catchAsync(async (req, res) => {
    const coupons = await Coupon.find().sort('-createdAt');
    res.json({ success: true, coupons });
  }),
  create: catchAsync(async (req, res) => {
    const coupon = await Coupon.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, coupon });
  }),
  update: catchAsync(async (req, res) => {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, coupon });
  }),
  remove: catchAsync(async (req, res) => {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  }),
};

// ════════════════════════════════════════════════
//  UPLOAD
// ════════════════════════════════════════════════
exports.upload = {
  productImages: catchAsync(async (req, res) => {
    if (!req.files?.length) throw new AppError('Không có file được upload', 400);
    // In production: upload to Cloudinary
    // const cloudinary = require('cloudinary').v2;
    // const results = await Promise.all(req.files.map(f => cloudinary.uploader.upload(f.path, { folder: 'norda/products' })));
    const urls = req.files.map(f => ({
      url: `${process.env.BACKEND_URL || 'http://localhost:5000'}/uploads/${f.filename}`,
      publicId: f.filename,
    }));
    res.json({ success: true, images: urls });
  }),
  remove: catchAsync(async (req, res) => {
    // In production: cloudinary.uploader.destroy(req.params.publicId)
    res.json({ success: true });
  }),
};

// ════════════════════════════════════════════════
//  PAYMENT
// ════════════════════════════════════════════════
exports.payment = {
  vnpayCreate: catchAsync(async (req, res) => {
    const { orderId, amount } = req.body;
    if (!process.env.VNPAY_TMN_CODE) throw new AppError('VNPay chưa được cấu hình', 503);

    const now    = new Date();
    const pad    = n => String(n).padStart(2,'0');
    const createDate = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

    // Build sorted param object (required by VNPay signature spec)
    const rawParams = {
      vnp_Version:    '2.1.0',
      vnp_Command:    'pay',
      vnp_TmnCode:    process.env.VNPAY_TMN_CODE,
      vnp_Amount:     String(Math.round(amount) * 100),
      vnp_CurrCode:   'VND',
      vnp_TxnRef:     orderId,
      vnp_OrderInfo:  `Thanh toan don hang ${orderId}`,
      vnp_OrderType:  'other',
      vnp_Locale:     'vn',
      vnp_ReturnUrl:  process.env.VNPAY_RETURN_URL || 'http://localhost:5000/api/payment/vnpay/callback',
      vnp_IpAddr:     req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1',
      vnp_CreateDate: createDate,
    };

    // Sort keys alphabetically (VNPay requirement)
    const sortedKeys = Object.keys(rawParams).sort();
    const signData = sortedKeys.map(k => `${k}=${encodeURIComponent(rawParams[k]).replace(/%20/g,'+')}`).join('&');

    // HMAC-SHA512 signature
    const hmac = crypto.createHmac('sha512', process.env.VNPAY_HASH_SECRET || '');
    const signature = hmac.update(signData, 'utf8').digest('hex');

    const queryStr = sortedKeys.map(k => `${k}=${encodeURIComponent(rawParams[k]).replace(/%20/g,'+')}`).join('&');
    const payUrl = `${process.env.VNPAY_URL}?${queryStr}&vnp_SecureHash=${signature}`;

    res.json({ success: true, payUrl });
  }),

  vnpayCallback: catchAsync(async (req, res) => {
    const { vnp_ResponseCode, vnp_TxnRef, vnp_SecureHash, ...rest } = req.query;

    // Verify signature
    if (process.env.VNPAY_HASH_SECRET) {
      const sortedKeys = Object.keys(rest).filter(k => k.startsWith('vnp_')).sort();
      const signData = sortedKeys.map(k => `${k}=${rest[k]}`).join('&');
      const hmac = crypto.createHmac('sha512', process.env.VNPAY_HASH_SECRET);
      const expected = hmac.update(signData, 'utf8').digest('hex');
      if (expected !== vnp_SecureHash) {
        return res.redirect(`${process.env.FRONTEND_URL}/order/${vnp_TxnRef}?payment=invalid`);
      }
    }

    if (vnp_ResponseCode === '00') {
      await Order.findOneAndUpdate(
        { orderCode: vnp_TxnRef },
        { paymentStatus: 'paid', paidAt: new Date(), paymentRef: req.query.vnp_TransactionNo }
      );
    }
    const status = vnp_ResponseCode === '00' ? 'success' : 'failed';
    res.redirect(`${process.env.FRONTEND_URL}/order/${vnp_TxnRef}?payment=${status}`);
  }),

  vnpayIPN: catchAsync(async (req, res) => {
    const { vnp_ResponseCode, vnp_TxnRef, vnp_SecureHash, vnp_TransactionNo, ...rest } = req.query;

    // Verify IPN signature
    if (process.env.VNPAY_HASH_SECRET) {
      const sortedKeys = Object.keys(rest).filter(k => k.startsWith('vnp_')).sort();
      const signData = sortedKeys.map(k => `${k}=${rest[k]}`).join('&');
      const hmac = crypto.createHmac('sha512', process.env.VNPAY_HASH_SECRET);
      const expected = hmac.update(signData, 'utf8').digest('hex');
      if (expected !== vnp_SecureHash)
        return res.json({ RspCode: '97', Message: 'Invalid Signature' });
    }

    const order = await Order.findOne({ orderCode: vnp_TxnRef });
    if (!order) return res.json({ RspCode: '01', Message: 'Order Not Found' });
    if (order.paymentStatus === 'paid') return res.json({ RspCode: '02', Message: 'Order Already Confirmed' });

    if (vnp_ResponseCode === '00') {
      order.paymentStatus = 'paid';
      order.paidAt        = new Date();
      order.paymentRef    = vnp_TransactionNo;
      await order.save();
    }
    res.json({ RspCode: '00', Message: 'Confirm Success' });
  }),
};

// ════════════════════════════════════════════════
//  AI — Tích hợp Claude API
// ════════════════════════════════════════════════
const getAnthropicClient = () => new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });

function safeParseJSON(raw) {
  // Try direct parse first
  try { return JSON.parse(raw); } catch(_) {}
  // Try removing markdown code blocks
  const cleaned = raw.replace(/```(?:json)?\s*/g, '').replace(/```\s*/g, '').trim();
  try { return JSON.parse(cleaned); } catch(_) {}
  // Try extracting JSON from text
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) { try { return JSON.parse(match[0]); } catch(_) {} }
  throw new Error('Không thể parse JSON từ AI response');
}

exports.ai = {

  // Chatbot bán hàng
  chat: catchAsync(async (req, res) => {
    const { messages, sessionId } = req.body;
    if (!messages?.length) throw new AppError('Thiếu messages', 400);

    const products = await Product.find({ status: 'active' })
      .select('name price oldPrice category').populate('category', 'name').limit(50).lean();

    const systemPrompt = `Bạn là NORDA Assistant — chuyên gia tư vấn nội thất văn phòng cao cấp.

DANH MỤC SẢN PHẨM HIỆN TẠI:
${products.map(p => `- ${p.name}: ${new Intl.NumberFormat('vi-VN').format(p.price)}₫`).join('\n')}

CHÍNH SÁCH:
- Miễn phí giao hàng đơn từ 5 triệu ₫
- Bảo hành 2-5 năm tùy sản phẩm
- Đổi trả 30 ngày không điều kiện  
- Lắp đặt miễn phí tận nơi
- Mã NORDA25 giảm 25% khi mua từ 2 sản phẩm
- Trả góp 0% 6-12 tháng

HƯỚNG DẪN:
- Trả lời thân thiện, ngắn gọn, bằng tiếng Việt
- Luôn gợi ý 1-3 sản phẩm cụ thể phù hợp nhu cầu
- Tạo urgency khi phù hợp (hàng có hạn, flash sale)
- Kết thúc bằng CTA hoặc số hotline 1800 6868`;

    const response = await getAnthropicClient().messages.create({
      model:      process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      max_tokens: 500,
      system:     systemPrompt,
      messages:   messages.slice(-10), // giữ 10 tin nhắn gần nhất
    });

    const reply = response.content[0].text;

    // Log conversation
    if (sessionId) {
      await ChatLog.findOneAndUpdate(
        { sessionId },
        {
          $push: {
            messages: [
              { role: 'user',      content: messages[messages.length - 1].content },
              { role: 'assistant', content: reply, tokens: response.usage?.output_tokens },
            ],
          },
          $inc: { totalMessages: 2 },
          user: req.user?.id,
        },
        { upsert: true, new: true }
      );
    }

    res.json({ success: true, reply, usage: response.usage });
  }),

  // AI Nhập sản phẩm
  analyzeProduct: catchAsync(async (req, res) => {
    const { text, mode = 'desc' } = req.body;
    if (!text?.trim()) throw new AppError('Thiếu nội dung phân tích', 400);

    const systemPrompt = `Bạn là AI chuyên gia nhập sản phẩm cho NORDA Interior.
Phân tích mô tả và trả về JSON CHÍNH XÁC (không markdown, không comment):
{
  "name": "Tên chuẩn SEO 50-70 ký tự",
  "slug": "url-slug-tieng-viet",
  "categorySlug": "ban-lam-viec|ghe-van-phong|sofa-tiep-khach|tu-ke",
  "brand": "NORDA Executive|NORDA Ergonomics|NORDA Meeting|NORDA Lounge|NORDA Storage|NORDA Active|NORDA Luxury|NORDA Workspace",
  "sku": "NORDA-XXXX",
  "badge": "new|sale|hot|null",
  "shortDesc": "Mô tả ngắn hấp dẫn 100-120 ký tự",
  "description": "Mô tả đầy đủ 200-300 ký tự",
  "price": number_vnd,
  "oldPrice": number_vnd_or_null,
  "costPrice": number_vnd,
  "material": "Chất liệu chi tiết",
  "warranty": "1 năm|2 năm|3 năm|5 năm",
  "origin": "Việt Nam|Hàn Quốc|Nhật Bản|Malaysia|Italy",
  "weight": number_kg,
  "sizes": ["size1", "size2"],
  "colors": [{"name": "Đen", "hex": "#1A1A18"}],
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
  "metaTitle": "Meta title 50-60 ký tự",
  "metaDesc": "Meta description 140-155 ký tự",
  "stock": number,
  "minStock": number,
  "qualityScore": {
    "name": 0-100,
    "description": 0-100,
    "price": 0-100,
    "seo": 0-100,
    "completeness": 0-100
  },
  "suggestions": [
    {"icon": "emoji", "title": "...", "desc": "..."}
  ]
}`;

    const response = await getAnthropicClient().messages.create({
      model:      process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      max_tokens: 1500,
      system:     systemPrompt,
      messages:   [{ role: 'user', content: `Phân tích sản phẩm: ${text}` }],
    });

    const raw  = response.content[0].text;
    const data = safeParseJSON(raw);
    res.json({ success: true, product: data, usage: response.usage });
  }),

  // AI SEO
  seoAnalysis: catchAsync(async (req, res) => {
    const { keyword, productId } = req.body;
    if (!keyword) throw new AppError('Thiếu từ khóa', 400);

    let productContext = '';
    if (productId) {
      const product = await Product.findById(productId).select('name description price category').populate('category','name');
      if (product) productContext = `Sản phẩm: ${product.name}, Danh mục: ${product.category?.name}, Giá: ${product.price}₫`;
    }

    const response = await getAnthropicClient().messages.create({
      model:      process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      max_tokens: 2000,
      system:     'Bạn là chuyên gia SEO e-commerce Việt Nam. Trả về JSON thuần, không markdown.',
      messages:   [{
        role: 'user',
        content: `Phân tích SEO cho từ khóa "${keyword}" — website nội thất văn phòng NORDA.
${productContext}
JSON: {
  "seoScore": 0-100,
  "grade": "A+|A|B+|B|C|D",
  "keywords": [{"kw":"...","volume":N,"difficulty":"easy|medium|hard","cpc":N,"intent":"mua|tim|so-sanh","recommend":"primary|secondary|lsi"}],
  "metaTitle": "...", "metaDesc": "...",
  "ogTitle": "...", "ogDesc": "...",
  "canonical": "https://norda.vn/san-pham/...",
  "h1": "...", "h2Tags": ["..."],
  "competitors": [{"name":"...","url":"...","score":N,"strengths":"..."}],
  "internalLinks": [{"url":"/...","anchor":"...","reason":"..."}],
  "tips": [{"type":"green|orange|red|blue","icon":"emoji","title":"...","desc":"...","action":"..."}],
  "checklist": [{"pass":true,"title":"...","desc":"...","fix":"..."}]
}`,
      }],
    });

    const data = safeParseJSON(response.content[0].text);
    res.json({ success: true, seo: data, usage: response.usage });
  }),

  // AI Analytics
  analytics: catchAsync(async (req, res) => {
    const { question } = req.body;
    if (!question) throw new AppError('Thiếu câu hỏi', 400);

    // Fetch real data
    const [totalRevenue, totalOrders, totalCustomers, topProducts] = await Promise.all([
      Order.aggregate([{ $match: { status: { $in: ['done','delivered'] } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([
        { $unwind: '$items' },
        { $group: { _id: '$items.product', totalSold: { $sum: '$items.qty' }, revenue: { $sum: '$items.total' } } },
        { $sort: { totalSold: -1 } }, { $limit: 5 },
        { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
        { $unwind: '$product' },
        { $project: { name: '$product.name', totalSold: 1, revenue: 1 } },
      ]),
    ]);

    const contextData = {
      totalRevenue:   totalRevenue[0]?.total || 0,
      totalOrders,
      totalCustomers,
      topProducts,
    };

    const response = await getAnthropicClient().messages.create({
      model:      process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      max_tokens: 800,
      system:     `Bạn là AI Business Analyst của NORDA Interior. Dữ liệu kinh doanh thực: ${JSON.stringify(contextData)}. Phân tích chuyên sâu, đưa ra insights cụ thể bằng tiếng Việt.`,
      messages:   [{ role: 'user', content: question }],
    });

    res.json({ success: true, answer: response.content[0].text, context: contextData });
  }),

  // AI viết nội dung
  writeContent: catchAsync(async (req, res) => {
    const { type, context, length = 'medium' } = req.body;
    const lengthMap = { short: 100, medium: 200, long: 400 };
    const maxTokens = lengthMap[length] * 3 || 600;

    const prompts = {
      'product-desc':  `Viết mô tả sản phẩm hấp dẫn cho: ${context}. ${lengthMap[length]} ký tự. Tập trung lợi ích người dùng.`,
      'meta-title':    `Viết 3 meta title SEO (50-60 ký tự) cho: ${context}. JSON: {"titles":["...","...","..."]}`,
      'meta-desc':     `Viết meta description SEO (145-158 ký tự) có CTA cho: ${context}. JSON: {"desc":"..."}`,
      'product-name':  `Viết 5 tên sản phẩm SEO (50-70 ký tự) cho: ${context}. JSON: {"names":["...","...","...","...","..."]}`,
      'tags':          `Tạo 10 tags SEO tiếng Việt cho: ${context}. JSON: {"tags":["...","...",...]}`,
    };

    const response = await getAnthropicClient().messages.create({
      model:      process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      max_tokens: maxTokens,
      messages:   [{ role: 'user', content: prompts[type] || `Viết ${type} cho: ${context}` }],
    });

    let result = response.content[0].text;
    try { result = safeParseJSON(result); } catch(e) {}
    res.json({ success: true, result, usage: response.usage });
  }),

  // AI gợi ý giá
  suggestPrice: catchAsync(async (req, res) => {
    const { productName, category, material } = req.body;
    const response = await getAnthropicClient().messages.create({
      model:      process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
      max_tokens: 300,
      messages: [{
        role: 'user',
        content: `Gợi ý giá bán cho: "${productName}", danh mục: ${category}, chất liệu: ${material}. Thị trường nội thất văn phòng Việt Nam 2025. JSON: {"costPrice":N,"salePrice":N,"originalPrice":N,"reasoning":"...","marketRange":"từ X đến Y triệu"}`,
      }],
    });
    const data = safeParseJSON(response.content[0].text);
    res.json({ success: true, pricing: data });
  }),

  // ───────────────────────────────────────────────
  //  NORDA AI — Tạo sản phẩm tự động (orchestrator)
  // ───────────────────────────────────────────────
  // POST /api/ai/norda-create  { idea, category?, autoPublish? }
  // Headers (tuỳ chọn — admin nhập trong UI cài đặt):
  //   X-Anthropic-Key: sk-ant-...
  //   X-Image-Service-Url: http://...
  //   X-Image-Service-Token: ...
  nordaCreate: catchAsync(async (req, res) => {
    const { idea, category, autoPublish } = req.body;
    if (!idea?.trim()) throw new AppError('Thiếu idea (mô tả ngắn về sản phẩm)', 400);

    const orchestrator = require('../ai/orchestrator');
    const result = await orchestrator.nordaCreateProduct({
      idea,
      category,
      autoPublish:        autoPublish !== false,
      userId:             req.user?.id,
      apiKey:             req.headers['x-anthropic-key'] || undefined,
      imageServiceUrl:    req.headers['x-image-service-url'] || undefined,
      imageServiceToken:  req.headers['x-image-service-token'] || undefined,
    });

    res.status(201).json({ success: true, ...result });
  }),

  // POST /api/ai/vision-create  (multipart: images[] + hint?, category?, autoPublish?)
  // Headers (tuỳ chọn):
  //   X-Anthropic-Key, X-OpenAI-Key  — override key
  //   X-AI-Engine: anthropic | openai (default = env VISION_PROVIDER hoặc anthropic)
  visionCreate: catchAsync(async (req, res) => {
    const files = req.files || [];
    if (!files.length) throw new AppError('Cần ít nhất 1 ảnh', 400);
    if (files.length > 4) throw new AppError('Tối đa 4 ảnh', 400);

    const { hint, category, autoPublish, engine } = req.body;
    const images = files.map(f => ({
      data:         f.buffer,
      mediaType:    f.mimetype || 'image/jpeg',
      originalName: f.originalname,
    }));

    const orchestrator = require('../ai/orchestrator');
    const result = await orchestrator.nordaCreateFromImages({
      images, hint, category,
      autoPublish:  autoPublish !== 'false' && autoPublish !== false,
      engine:       engine || req.headers['x-ai-engine'] || undefined,
      apiKey:       req.headers['x-anthropic-key'] || undefined,
      openaiApiKey: req.headers['x-openai-key'] || undefined,
      userId:       req.user?.id,
    });

    res.status(201).json({ success: true, ...result });
  }),

  // POST /api/ai/test-key  — test API key cho engine cụ thể
  // Body/Header: ?engine=anthropic|openai, header X-Anthropic-Key hoặc X-OpenAI-Key
  testKey: catchAsync(async (req, res) => {
    const engine = (req.query.engine || req.body?.engine || 'anthropic').toLowerCase();
    const { getProvider } = require('../ai/vision-providers');
    const provider = getProvider(engine);

    const userKey = engine === 'openai'
      ? req.headers['x-openai-key']
      : req.headers['x-anthropic-key'];

    try {
      const result = await provider.testKey(userKey);
      res.json({ ...result, engine: provider.name, source: userKey ? 'header' : 'env' });
    } catch (err) {
      res.status(400).json({ ok: false, engine: provider.name, error: err?.message || 'Test failed' });
    }
  }),

  // POST /api/ai/image-callback  (image service gọi về)
  // Body: { request_id, slug, status, files[], errors[] } — xem CONTRACT.md
  imageCallback: catchAsync(async (req, res) => {
    // Bảo mật: nếu cấu hình IMAGE_SERVICE_TOKEN thì bắt buộc match
    const expected = process.env.IMAGE_SERVICE_TOKEN;
    if (expected) {
      const got = (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '');
      if (got !== expected) throw new AppError('Image callback unauthorized', 401);
    }

    const orchestrator = require('../ai/orchestrator');
    const result = await orchestrator.handleImageCallback(req.body);
    res.json({ success: true, ...result });
  }),

  // POST /api/ai/sync-folders  — đồng bộ tất cả folder uploads/products/* vào MongoDB
  syncFolders: catchAsync(async (req, res) => {
    const orchestrator = require('../ai/orchestrator');
    const result = await orchestrator.syncFoldersToDB();
    res.json({ success: true, ...result });
  }),

  // GET /api/ai/brand-config  — toàn bộ cấu hình AI cho mọi danh mục
  brandConfigGet: catchAsync(async (req, res) => {
    const { getCategoryConfig } = require('../ai/norda-brand');
    res.json({ success: true, config: getCategoryConfig() });
  }),

  // PUT /api/ai/brand-config/:category  — cập nhật config 1 danh mục
  // Body: { name?, descriptionFocus?, mustInclude?, keywordsHint?, priceFactors?, targetAudience?, toneNote? }
  brandConfigUpdate: catchAsync(async (req, res) => {
    const { updateCategoryConfig } = require('../ai/norda-brand');
    const cat = req.params.category;
    if (!['ban','ghe','sofa','tu'].includes(cat)) {
      throw new AppError('Danh mục không hợp lệ', 400);
    }
    const updated = updateCategoryConfig(cat, req.body || {});
    res.json({ success: true, category: cat, config: updated });
  }),

  // POST /api/ai/approve/:slug  (admin duyệt thủ công sang active)
  approveProduct: catchAsync(async (req, res) => {
    const orchestrator = require('../ai/orchestrator');
    const result = await orchestrator.approveProduct(req.params.slug);
    res.json({ success: true, ...result });
  }),

  // ─── Library (folder explorer) ───────────────
  // GET /api/ai/library  → liệt kê tất cả folder sản phẩm AI sinh
  libraryList: catchAsync(async (req, res) => {
    const fs   = require('fs/promises');
    const path = require('path');
    const root = path.resolve(process.cwd(), 'uploads', 'products');
    let entries = [];
    try {
      const dirs = await fs.readdir(root, { withFileTypes: true });
      for (const d of dirs) {
        if (!d.isDirectory()) continue;
        const folder = path.join(root, d.name);
        let meta = null;
        try {
          const raw = await fs.readFile(path.join(folder, 'meta.json'), 'utf8');
          meta = JSON.parse(raw);
        } catch (_) {}
        const files = (await fs.readdir(folder)).filter(f => f !== 'meta.json');
        entries.push({
          slug:    d.name,
          name:    meta?.name || d.name,
          status:  meta?.status || 'unknown',
          sku:     meta?.sku || null,
          price:   meta?.price || null,
          createdAt: meta?.ai?.content_at || null,
          fileCount: files.length,
          imageCount: files.filter(f => /\.(jpe?g|png|webp)$/i.test(f)).length,
          publicPath: `/uploads/products/${d.name}`,
        });
      }
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    entries.sort((a,b) => (b.createdAt||'').localeCompare(a.createdAt||''));
    res.json({ success: true, root, count: entries.length, entries });
  }),

  // GET /api/ai/library/:slug  → chi tiết 1 folder (meta + files)
  libraryGet: catchAsync(async (req, res) => {
    const fs   = require('fs/promises');
    const path = require('path');
    const slug = req.params.slug.replace(/[^a-z0-9-]/gi, '');
    const folder = path.resolve(process.cwd(), 'uploads', 'products', slug);
    let meta = null;
    try {
      meta = JSON.parse(await fs.readFile(path.join(folder, 'meta.json'), 'utf8'));
    } catch (_) {
      throw new AppError(`Không tìm thấy folder: ${slug}`, 404);
    }
    const files = (await fs.readdir(folder))
      .filter(f => f !== 'meta.json')
      .map(f => ({
        name: f,
        url:  `/uploads/products/${slug}/${f}`,
        isImage: /\.(jpe?g|png|webp|gif)$/i.test(f),
      }));
    res.json({
      success:    true,
      slug,
      folder,
      publicPath: `/uploads/products/${slug}`,
      meta,
      files,
    });
  }),

  // POST /api/ai/open-folder/:slug  → mở folder trong OS File Explorer (chỉ dev)
  openFolder: catchAsync(async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError('Open folder chỉ hỗ trợ ở chế độ development', 403);
    }
    const path = require('path');
    const { exec } = require('child_process');
    const slug = req.params.slug.replace(/[^a-z0-9-]/gi, '');
    const folder = path.resolve(process.cwd(), 'uploads', 'products', slug);
    const cmd = process.platform === 'win32' ? `explorer.exe "${folder}"`
              : process.platform === 'darwin' ? `open "${folder}"`
              : `xdg-open "${folder}"`;
    exec(cmd, (err) => {
      // explorer.exe trả exit code 1 ngay cả khi thành công → bỏ qua err
      if (err && process.platform !== 'win32') logger.warn(`open-folder: ${err.message}`);
    });
    res.json({ success: true, folder, platform: process.platform });
  }),
};

// ════════════════════════════════════════════════
//  DASHBOARD
// ════════════════════════════════════════════════
exports.dashboard = {
  stats: catchAsync(async (req, res) => {
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const prev  = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [revenue, prevRevenue, orders, prevOrders, customers, pendingOrders, lowStock] = await Promise.all([
      Order.aggregate([{ $match: { status: { $in: ['done','delivered'] }, createdAt: { $gte: start } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.aggregate([{ $match: { status: { $in: ['done','delivered'] }, createdAt: { $gte: prev, $lte: prevEnd } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.countDocuments({ createdAt: { $gte: start } }),
      Order.countDocuments({ createdAt: { $gte: prev, $lte: prevEnd } }),
      User.countDocuments({ role: 'customer' }),
      Order.countDocuments({ status: 'pending' }),
      Product.find({ $expr: { $lte: ['$stock', '$minStock'] }, status: 'active' }).select('name stock minStock').lean(),
    ]);

    const rev     = revenue[0]?.total || 0;
    const prevRev = prevRevenue[0]?.total || 0;

    res.json({
      success: true,
      stats: {
        revenue:        rev,
        revenueChange:  prevRev ? ((rev - prevRev) / prevRev * 100).toFixed(1) : 0,
        orders,
        ordersChange:   prevOrders ? ((orders - prevOrders) / prevOrders * 100).toFixed(1) : 0,
        customers,
        pendingOrders,
        lowStockCount:  lowStock.length,
        lowStockItems:  lowStock,
      },
    });
  }),

  revenue: catchAsync(async (req, res) => {
    const months = 12;
    const data = await Order.aggregate([
      { $match: { status: { $in: ['done','delivered'] }, createdAt: { $gte: new Date(Date.now() - months * 30 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);
    res.json({ success: true, revenue: data });
  }),

  topProducts: catchAsync(async (req, res) => {
    const products = await Product.find({ status: 'active' })
      .select('name price images soldCount ratingAvg ratingCount category')
      .populate('category','name')
      .sort('-soldCount')
      .limit(10)
      .lean();
    res.json({ success: true, products });
  }),

  recentOrders: catchAsync(async (req, res) => {
    const orders = await Order.find()
      .populate('user','name email')
      .sort('-createdAt')
      .limit(20)
      .lean();
    res.json({ success: true, orders });
  }),

  lowStock: catchAsync(async (req, res) => {
    const products = await Product.find({
      $expr: { $lte: ['$stock', '$minStock'] }, status: 'active'
    }).select('name stock minStock images').lean();
    res.json({ success: true, products });
  }),
};

// ════════════════════════════════════════════════
//  USERS (Admin)
// ════════════════════════════════════════════════
exports.users = {
  list: catchAsync(async (req, res) => {
    const { page = 1, limit = 20, search, tier, role } = req.query;
    const filter = {};
    if (search) filter.$or = [{ name: new RegExp(search,'i') }, { email: new RegExp(search,'i') }];
    if (tier)   filter.tier = tier;
    if (role)   filter.role = role;
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(filter).sort('-createdAt').skip(skip).limit(+limit),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, total, page: +page, users });
  }),
  getOne: catchAsync(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('Không tìm thấy user', 404);
    res.json({ success: true, user });
  }),
  update: catchAsync(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, user });
  }),
  remove: catchAsync(async (req, res) => {
    await User.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true });
  }),
  updateTier: catchAsync(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.params.id, { tier: req.body.tier }, { new: true });
    res.json({ success: true, user });
  }),
};
