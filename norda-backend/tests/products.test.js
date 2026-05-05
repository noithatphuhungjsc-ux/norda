// tests/products.test.js — Products API Tests
'use strict';
const request  = require('supertest');
const mongoose = require('mongoose');
const app      = require('../src/app');
const { User, Category, Product } = require('../src/models');

let adminToken, categoryId, productId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/norda_test');

  // Create test admin
  const admin = await User.create({
    name: 'Admin Test', email: 'admin-test@test.com',
    password: 'Admin@123456', role: 'admin', isVerified: true,
  });
  const loginRes = await request(app).post('/api/auth/login')
    .send({ email: 'admin-test@test.com', password: 'Admin@123456' });
  adminToken = loginRes.body.access;

  // Create test category
  const cat = await Category.create({ name: 'Test Category', slug: 'test-category' });
  categoryId = cat._id;
});

afterAll(async () => {
  await User.deleteMany({ email: 'admin-test@test.com' });
  await Category.deleteMany({ slug: 'test-category' });
  await Product.deleteMany({ sku: /^TEST/ });
  await mongoose.connection.close();
});

describe('GET /api/products', () => {
  it('should return products list', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  it('should support pagination', async () => {
    const res = await request(app).get('/api/products?page=1&limit=5');
    expect(res.body.limit).toBe(5);
  });
});

describe('POST /api/products', () => {
  it('should create a product (admin)', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Product', sku: 'TEST-001',
        price: 1000000, category: categoryId.toString(),
        stock: 10, status: 'active',
      });

    expect(res.status).toBe(201);
    expect(res.body.product.name).toBe('Test Product');
    productId = res.body.product._id;
  });

  it('should reject without auth', async () => {
    const res = await request(app).post('/api/products')
      .send({ name: 'Unauthorized', price: 100, category: categoryId, stock: 1 });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/products/:id', () => {
  it('should get product by id', async () => {
    if (!productId) return;
    const res = await request(app).get(`/api/products/${productId}`);
    expect(res.status).toBe(200);
    expect(res.body.product._id).toBe(productId);
  });

  it('should return 404 for invalid id', async () => {
    const res = await request(app).get('/api/products/invalid-id-format');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/products/search', () => {
  it('should search products by keyword', async () => {
    const res = await request(app).get('/api/products/search?q=Test');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  it('should fail without search keyword', async () => {
    const res = await request(app).get('/api/products/search');
    expect(res.status).toBe(400);
  });

  it('should fail with empty search keyword', async () => {
    const res = await request(app).get('/api/products/search?q=');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/products — filtering by category', () => {
  it('should filter products by category', async () => {
    const res = await request(app).get(`/api/products?cat=${categoryId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  it('should filter products by price range', async () => {
    const res = await request(app).get('/api/products?minPrice=500000&maxPrice=2000000');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  it('should return empty array for non-existent category', async () => {
    const fakeId = '000000000000000000000000';
    const res = await request(app).get(`/api/products?cat=${fakeId}`);
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(0);
  });
});

describe('PUT /api/products/:id', () => {
  it('should update a product (admin)', async () => {
    if (!productId) return;
    const res = await request(app)
      .put(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Test Product', price: 1500000 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.product.name).toBe('Updated Test Product');
    expect(res.body.product.price).toBe(1500000);
  });

  it('should reject update without auth', async () => {
    if (!productId) return;
    const res = await request(app)
      .put(`/api/products/${productId}`)
      .send({ name: 'Unauthorized Update' });

    expect(res.status).toBe(401);
  });

  it('should return 404 for non-existent product', async () => {
    const fakeId = '000000000000000000000000';
    const res = await request(app)
      .put(`/api/products/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Ghost Product' });

    expect(res.status).toBe(404);
  });
});

describe('GET /api/products/featured', () => {
  it('should return featured products list', async () => {
    const res = await request(app).get('/api/products/featured');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  it('should return at most 8 featured products', async () => {
    const res = await request(app).get('/api/products/featured');
    expect(res.body.products.length).toBeLessThanOrEqual(8);
  });
});
