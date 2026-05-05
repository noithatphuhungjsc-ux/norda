// src/utils/seed.js — Database Seeder
'use strict';
require('dotenv').config();
const mongoose = require('mongoose');
const { User, Category, Product, Coupon } = require('../models');
const logger = require('./logger');

const CATEGORIES = [
  { name: 'Bàn làm việc',    slug: 'ban-lam-viec',    icon: '🗄️', order: 1, productCount: 0 },
  { name: 'Ghế văn phòng',   slug: 'ghe-van-phong',   icon: '🪑', order: 2, productCount: 0 },
  { name: 'Sofa tiếp khách', slug: 'sofa-tiep-khach', icon: '🛋️', order: 3, productCount: 0 },
  { name: 'Tủ & Kệ',         slug: 'tu-ke',           icon: '🗃️', order: 4, productCount: 0 },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    logger.info('Starting database seed...');

    await Promise.all([User.deleteMany(), Category.deleteMany(), Product.deleteMany(), Coupon.deleteMany()]);
    logger.info('Existing data cleared');

    const admin = await User.create({
      name: 'Admin NORDA', email: 'admin@norda.vn',
      password: 'Admin@123456', role: 'admin', isVerified: true,
    });
    await User.create({
      name: 'Demo Customer', email: 'demo@norda.vn',
      password: 'Demo@123456', role: 'customer', isVerified: true,
    });
    logger.info('Users created');

    const cats = await Category.insertMany(CATEGORIES);
    const catMap = {};
    cats.forEach(c => { catMap[c.slug] = c._id; });
    logger.info(`${cats.length} categories created`);

    const products = [
      {
        name: 'Bàn giám đốc Nordic Oak 160cm', slug: 'ban-giam-doc-nordic-oak-160cm',
        brand: 'NORDA Executive', sku: 'NORDA-0001',
        category: catMap['ban-lam-viec'], badge: 'new', status: 'active',
        price: 45900000, oldPrice: null, costPrice: 25000000, isFeatured: true,
        shortDesc: 'Bàn giám đốc gỗ sồi tự nhiên thiết kế Scandinavian. Bảo hành 5 năm.',
        description: 'Bàn giám đốc Nordic Oak phong cách Scandinavian. Gỗ sồi nguyên khối xử lý dầu tự nhiên. Khung thép sơn tĩnh điện bền bỉ, chân điều chỉnh độ cao.',
        material: 'Gỗ sồi tự nhiên + Khung thép sơn tĩnh điện', warranty: '5 năm', origin: 'Việt Nam', weight: 45,
        colors: [{ name: 'Walnut', hex: '#6B4F35' }, { name: 'Đen', hex: '#1C1C1A' }],
        sizes: ['140×70cm', '160×80cm', '180×90cm'],
        tags: ['bàn giám đốc','bàn làm việc cao cấp','gỗ sồi','nội thất văn phòng'],
        stock: 8, minStock: 3, soldCount: 142, ratingAvg: 4.9, ratingCount: 28,
        images: [{ url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900&q=80', isMain: true }],
        metaTitle: 'Bàn Giám Đốc Nordic Oak 160cm | NORDA Interior',
        metaDesc: 'Mua bàn giám đốc Nordic Oak gỗ sồi tự nhiên. Bảo hành 5 năm, giao hàng & lắp đặt miễn phí!',
        createdBy: admin._id,
      },
      {
        name: 'Ghế công thái học Ergo Pro X', slug: 'ghe-cong-thai-hoc-ergo-pro-x',
        brand: 'NORDA Ergonomics', sku: 'NORDA-0002',
        category: catMap['ghe-van-phong'], badge: 'sale', status: 'active',
        price: 18500000, oldPrice: 23100000, costPrice: 10000000, isFeatured: true,
        shortDesc: 'Ghế ergonomic 12 điểm điều chỉnh, lưới 3D thoáng khí. Bán chạy nhất!',
        description: 'Thiết kế bởi chuyên gia công thái học, 12 điểm điều chỉnh linh hoạt. Lưới 3D thoáng khí, phù hợp ngồi 8 tiếng không mỏi lưng.',
        material: 'Lưới 3D thoáng khí + Khung nhôm đúc', warranty: '3 năm', origin: 'Việt Nam', weight: 18,
        colors: [{ name: 'Đen', hex: '#1C1C1A' }, { name: 'Xanh rêu', hex: '#4D6358' }],
        sizes: ['Tiêu chuẩn', 'XL (Tải 120kg)'],
        tags: ['ghế công thái học','ergonomic','ghế lưới','ghế văn phòng cao cấp'],
        stock: 22, minStock: 5, soldCount: 389, ratingAvg: 4.8, ratingCount: 156,
        images: [{ url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=900&q=80', isMain: true }],
        metaTitle: 'Ghế Công Thái Học Ergo Pro X - Giảm 20% | NORDA',
        metaDesc: 'Ghế Ergo Pro X giảm 20%, chỉ 18.5 triệu. 12 điểm điều chỉnh, lưới 3D. Giao hàng miễn phí!',
        createdBy: admin._id,
      },
      {
        name: 'Sofa tiếp khách L-Shape 3m', slug: 'sofa-tiep-khach-l-shape-3m',
        brand: 'NORDA Lounge', sku: 'NORDA-0003',
        category: catMap['sofa-tiep-khach'], badge: null, status: 'active',
        price: 35600000, oldPrice: null, costPrice: 19000000,
        shortDesc: 'Sofa L-Shape sang trọng, vải cao cấp chống thấm, khung gỗ sồi tự nhiên.',
        description: 'Sofa L-Shape tạo ấn tượng mạnh với đối tác. Vải cao cấp dễ vệ sinh, khung gỗ sồi tự nhiên bền bỉ.',
        material: 'Vải chống thấm cao cấp + Khung gỗ sồi', warranty: '3 năm', origin: 'Việt Nam', weight: 85,
        colors: [{ name: 'Xám', hex: '#888880' }, { name: 'Đen', hex: '#1C1C1A' }],
        sizes: ['3 chỗ', '4 chỗ', 'Góc L'],
        tags: ['sofa tiếp khách','sofa văn phòng','sofa L','ghế tiếp khách'],
        stock: 3, minStock: 2, soldCount: 45, ratingAvg: 4.9, ratingCount: 19,
        images: [{ url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80', isMain: true }],
        createdBy: admin._id,
      },
      {
        name: 'Tủ hồ sơ Walnut 4 ngăn', slug: 'tu-ho-so-walnut-4-ngan',
        brand: 'NORDA Storage', sku: 'NORDA-0004',
        category: catMap['tu-ke'], badge: 'hot', status: 'active',
        price: 12400000, oldPrice: null, costPrice: 6500000,
        shortDesc: 'Tủ hồ sơ vân gỗ Walnut sang trọng, khóa điện tử mã 6 số.',
        description: 'Tủ hồ sơ 4 ngăn với vân gỗ Walnut cao cấp, khóa điện tử an toàn, tải 30kg/ngăn.',
        material: 'Gỗ Walnut veneer + Khóa điện tử', warranty: '2 năm', origin: 'Việt Nam', weight: 35,
        colors: [{ name: 'Walnut', hex: '#6B4F35' }, { name: 'Đen', hex: '#1C1C1A' }],
        sizes: ['2 ngăn', '3 ngăn', '4 ngăn'],
        tags: ['tủ hồ sơ','tủ văn phòng','tủ khóa','lưu trữ văn phòng'],
        stock: 14, minStock: 4, soldCount: 213, ratingAvg: 4.5, ratingCount: 87,
        images: [{ url: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80', isMain: true }],
        createdBy: admin._id,
      },
    ];

    // Workaround Mongoose 8.x bug với array fields + text index — dùng new + save({validateBeforeSave:false})
    for (const p of products) {
      const doc = new Product(p);
      await doc.save({ validateBeforeSave: false });
    }
    await Category.updateOne({ slug: 'ban-lam-viec' },    { productCount: 1 });
    await Category.updateOne({ slug: 'ghe-van-phong' },   { productCount: 1 });
    await Category.updateOne({ slug: 'sofa-tiep-khach' }, { productCount: 1 });
    await Category.updateOne({ slug: 'tu-ke' },           { productCount: 1 });
    logger.info(`${products.length} products created`);

    await Coupon.insertMany([
      {
        code: 'NORDA25', type: 'percent', value: 25,
        minOrderValue: 10000000, maxDiscount: 5000000, usageLimit: 500,
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        description: 'Giảm 25% khi mua từ 2 sản phẩm (tối đa 5 triệu)', createdBy: admin._id,
      },
      {
        code: 'NEWCUS', type: 'fixed', value: 500000,
        minOrderValue: 3000000, usageLimit: 1000, userLimit: 1,
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        description: 'Giảm 500.000₫ cho khách hàng mới', createdBy: admin._id,
      },
      {
        code: 'FREESHIP', type: 'fixed', value: 50000,
        minOrderValue: 0, usageLimit: null,
        endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        description: 'Miễn phí vận chuyển', createdBy: admin._id,
      },
    ]);
    logger.info('Coupons created');

    logger.info('=== SEED COMPLETED ===');
    logger.info('Admin:   admin@norda.vn   / Admin@123456');
    logger.info('Demo:    demo@norda.vn    / Demo@123456');
    process.exit(0);
  } catch (err) {
    logger.error('Seed failed:', err.message);
    process.exit(1);
  }
}

if (require.main === module) seed();
module.exports = seed;
