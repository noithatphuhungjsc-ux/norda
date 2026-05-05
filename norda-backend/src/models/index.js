// src/models/index.js — All Mongoose Models
'use strict';

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const slugify  = require('slugify');

// ══════════════════════════════════════════════════
//  USER MODEL
// ══════════════════════════════════════════════════
const userSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true, maxlength: 100 },
  email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:     { type: String, required: true, minlength: 6, select: false },
  phone:        { type: String, trim: true },
  avatar:       { type: String, default: null },
  role:         { type: String, enum: ['customer', 'staff', 'admin'], default: 'customer' },
  tier:         { type: String, enum: ['new', 'regular', 'silver', 'gold', 'vip'], default: 'new' },
  addresses: [{
    label:    String,
    fullname: String,
    phone:    String,
    address:  String,
    district: String,
    city:     String,
    isDefault: { type: Boolean, default: false },
  }],
  totalSpend:   { type: Number, default: 0 },
  totalOrders:  { type: Number, default: 0 },
  isActive:     { type: Boolean, default: true },
  isVerified:   { type: Boolean, default: false },
  refreshToken: { type: String, select: false },
  resetPasswordToken:   { type: String, select: false },
  resetPasswordExpire:  { type: Date, select: false },
  lastLogin:    { type: Date },
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Auto-update tier based on totalSpend
userSchema.methods.updateTier = function() {
  const s = this.totalSpend;
  if      (s >= 200_000_000) this.tier = 'vip';
  else if (s >= 100_000_000) this.tier = 'gold';
  else if (s >= 50_000_000)  this.tier = 'silver';
  else if (s >= 5_000_000)   this.tier = 'regular';
  else                        this.tier = 'new';
};

userSchema.virtual('displayTier').get(function() {
  const map = { new: 'Mới', regular: 'Thường', silver: 'Bạc', gold: 'Vàng', vip: 'VIP' };
  return map[this.tier] || this.tier;
});

// ══════════════════════════════════════════════════
//  CATEGORY MODEL
// ══════════════════════════════════════════════════
const categorySchema = new mongoose.Schema({
  name:        { type: String, required: true, unique: true, trim: true },
  slug:        { type: String, unique: true },
  description: String,
  image:       String,
  icon:        String,
  parent:      { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  order:       { type: Number, default: 0 },
  isActive:    { type: Boolean, default: true },
  productCount:{ type: Number, default: 0 },
}, { timestamps: true });

categorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, locale: 'vi', strict: true });
  }
  next();
});

// ══════════════════════════════════════════════════
//  PRODUCT MODEL
// ══════════════════════════════════════════════════
const productSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true, maxlength: 200 },
  slug:         { type: String, unique: true },
  shortDesc:    { type: String, maxlength: 300 },
  description:  { type: String },
  brand:        { type: String, trim: true },
  sku:          { type: String, unique: true, sparse: true },
  category:     { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  images: [{
    url:       { type: String, required: true },
    publicId:  String,
    isMain:    { type: Boolean, default: false },
    alt:       String,
  }],
  price:        { type: Number, required: true, min: 0 },
  oldPrice:     { type: Number, default: null, min: 0 },
  costPrice:    { type: Number, default: 0, min: 0, select: false }, // giá nhập (ẩn với khách)
  badge:        { type: String, enum: ['new', 'sale', 'hot', null], default: null },
  status:       { type: String, enum: ['active', 'draft', 'hidden', 'out_of_stock'], default: 'active' },

  // Variants
  colors: [{
    name:  String,
    hex:   String,
    image: String,
  }],
  sizes:  [{ type: String }],

  // Specs
  material:    String,
  warranty:    { type: String, default: '2 năm' },
  origin:      { type: String, default: 'Việt Nam' },
  weight:      Number,   // kg
  dimensions:  String,   // WxDxH

  // Inventory
  stock:        { type: Number, required: true, default: 0, min: 0 },
  minStock:     { type: Number, default: 10 },
  soldCount:    { type: Number, default: 0 },

  // SEO
  metaTitle:    { type: String, maxlength: 70 },
  metaDesc:     { type: String, maxlength: 170 },
  metaOgTitle:  String,
  metaOgDesc:   String,
  canonical:    String,
  h1Tag:        String,
  h2Tags:       [String],
  tags:         [String],
  schema:       String,  // JSON-LD

  // Ratings
  ratingAvg:    { type: Number, default: 0, min: 0, max: 5 },
  ratingCount:  { type: Number, default: 0 },

  isFeatured:   { type: Boolean, default: false },
  createdBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

productSchema.pre('save', function(next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = slugify(this.name, { lower: true, locale: 'vi', strict: true });
  }
  next();
});

productSchema.virtual('discountPct').get(function() {
  if (!this.oldPrice || this.oldPrice <= this.price) return 0;
  return Math.round((1 - this.price / this.oldPrice) * 100);
});

productSchema.virtual('inStock').get(function() {
  return this.stock > 0;
});

productSchema.virtual('mainImage').get(function() {
  if (!this.images?.length) return null;
  return this.images.find(i => i.isMain)?.url || this.images[0]?.url;
});

productSchema.index({ name: 'text', description: 'text', tags: 'text', brand: 'text' });
productSchema.index({ category: 1, status: 1, price: 1 });
productSchema.index({ slug: 1 });
productSchema.index({ soldCount: -1 });
productSchema.index({ createdAt: -1 });

// ══════════════════════════════════════════════════
//  REVIEW MODEL
// ══════════════════════════════════════════════════
const reviewSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order:    { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  rating:   { type: Number, required: true, min: 1, max: 5 },
  title:    { type: String, maxlength: 100 },
  comment:  { type: String, maxlength: 1000 },
  images:   [String],
  isVerified: { type: Boolean, default: false }, // đã mua hàng thật
  isApproved: { type: Boolean, default: true },
  helpful:  { type: Number, default: 0 },
}, { timestamps: true });

reviewSchema.index({ product: 1, user: 1 }, { unique: true });

// Update product rating on save/remove
const updateProductRating = async (productId) => {
  const stats = await mongoose.model('Review').aggregate([
    { $match: { product: productId, isApproved: true } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await mongoose.model('Product').findByIdAndUpdate(productId, {
    ratingAvg:   stats[0]?.avg   || 0,
    ratingCount: stats[0]?.count || 0,
  });
};

reviewSchema.post('save', function() { updateProductRating(this.product); });
reviewSchema.post('deleteOne', { document: true }, function() { updateProductRating(this.product); });

// ══════════════════════════════════════════════════
//  COUPON MODEL
// ══════════════════════════════════════════════════
const couponSchema = new mongoose.Schema({
  code:          { type: String, required: true, unique: true, uppercase: true, trim: true },
  type:          { type: String, enum: ['percent', 'fixed'], required: true },
  value:         { type: Number, required: true, min: 0 },   // % hoặc VND
  minOrderValue: { type: Number, default: 0 },
  maxDiscount:   { type: Number, default: null },             // null = không giới hạn
  usageLimit:    { type: Number, default: null },
  usedCount:     { type: Number, default: 0 },
  userLimit:     { type: Number, default: 1 },                // 1 user dùng tối đa mấy lần
  startDate:     { type: Date, default: Date.now },
  endDate:       { type: Date, required: true },
  isActive:      { type: Boolean, default: true },
  applicableCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  description:   String,
  createdBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

couponSchema.methods.isValid = function() {
  const now = new Date();
  if (!this.isActive) return { valid: false, msg: 'Mã giảm giá không còn hiệu lực' };
  if (now < this.startDate) return { valid: false, msg: 'Mã chưa có hiệu lực' };
  if (now > this.endDate)   return { valid: false, msg: 'Mã đã hết hạn' };
  if (this.usageLimit && this.usedCount >= this.usageLimit)
    return { valid: false, msg: 'Mã đã hết lượt sử dụng' };
  return { valid: true };
};

couponSchema.methods.calcDiscount = function(orderTotal) {
  if (orderTotal < this.minOrderValue) return 0;
  let discount = this.type === 'percent'
    ? Math.round(orderTotal * this.value / 100)
    : this.value;
  if (this.maxDiscount) discount = Math.min(discount, this.maxDiscount);
  return Math.min(discount, orderTotal);
};

// ══════════════════════════════════════════════════
//  ORDER MODEL
// ══════════════════════════════════════════════════
const orderItemSchema = new mongoose.Schema({
  product:   { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name:      String,
  image:     String,
  price:     { type: Number, required: true },
  qty:       { type: Number, required: true, min: 1 },
  color:     String,
  size:      String,
  total:     Number,
}, { _id: false });

orderItemSchema.pre('save', function() {
  this.total = this.price * this.qty;
});

const orderSchema = new mongoose.Schema({
  orderCode:   { type: String, unique: true },
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  guestInfo: {
    name:  String,
    phone: String,
    email: String,
  },
  items:       [orderItemSchema],
  shippingAddress: {
    fullname: { type: String, required: true },
    phone:    { type: String, required: true },
    address:  { type: String, required: true },
    district: String,
    city:     { type: String, required: true },
    note:     String,
  },
  subtotal:      { type: Number, required: true },
  shippingFee:   { type: Number, default: 0 },
  discount:      { type: Number, default: 0 },
  total:         { type: Number, required: true },
  coupon:        { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', default: null },
  couponCode:    String,

  paymentMethod: { type: String, enum: ['cod', 'bank_transfer', 'vnpay', 'momo', 'credit_card'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  paymentRef:    String,   // mã giao dịch từ cổng thanh toán
  paidAt:        Date,

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'done', 'cancelled'],
    default: 'pending',
  },
  statusHistory: [{
    status:    String,
    note:      String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date, default: Date.now },
  }],

  trackingCode:  String,
  carrier:       String,
  notes:         String,
  cancelReason:  String,
  installedAt:   Date,   // ngày lắp đặt
  isInstallRequired: { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// Auto-generate orderCode
orderSchema.pre('save', async function(next) {
  if (!this.orderCode) {
    const date = new Date();
    const prefix = `ND${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}`;
    const count = await mongoose.model('Order').countDocuments();
    this.orderCode = `${prefix}${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

orderSchema.index({ orderCode: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

// ══════════════════════════════════════════════════
//  CART MODEL (server-side cart, optional)
// ══════════════════════════════════════════════════
const cartSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    qty:     { type: Number, default: 1, min: 1 },
    color:   String,
    size:    String,
    addedAt: { type: Date, default: Date.now },
  }],
  updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

cartSchema.pre('save', function() { this.updatedAt = new Date(); });

cartSchema.virtual('itemCount').get(function() {
  return this.items.reduce((sum, item) => sum + item.qty, 0);
});

// ══════════════════════════════════════════════════
//  CHAT LOG MODEL (chatbot history)
// ══════════════════════════════════════════════════
const chatLogSchema = new mongoose.Schema({
  sessionId:    { type: String, required: true },
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  messages: [{
    role:      { type: String, enum: ['user', 'assistant'], required: true },
    content:   { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    tokens:    Number,
  }],
  resolved:     { type: Boolean, default: false },
  satisfaction: { type: Number, min: 1, max: 5, default: null },
  leadCaptured: { type: Boolean, default: false },
  contactInfo:  { name: String, phone: String, email: String },
  totalMessages:{ type: Number, default: 0 },
  source:       { type: String, default: 'website' },
}, { timestamps: true });

chatLogSchema.index({ sessionId: 1 });
chatLogSchema.index({ createdAt: -1 });

// ══════════════════════════════════════════════════
//  EXPORTS
// ══════════════════════════════════════════════════
const User     = mongoose.model('User',     userSchema);
const Category = mongoose.model('Category', categorySchema);
const Product  = mongoose.model('Product',  productSchema);
const Review   = mongoose.model('Review',   reviewSchema);
const Coupon   = mongoose.model('Coupon',   couponSchema);
const Order    = mongoose.model('Order',    orderSchema);
const Cart     = mongoose.model('Cart',     cartSchema);
const ChatLog  = mongoose.model('ChatLog',  chatLogSchema);

module.exports = { User, Category, Product, Review, Coupon, Order, Cart, ChatLog };
