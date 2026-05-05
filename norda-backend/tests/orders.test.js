// tests/orders.test.js — Orders API Tests
'use strict';
const request  = require('supertest');
const mongoose = require('mongoose');
const app      = require('../src/app');
const { User, Category, Product, Order } = require('../src/models');

let userToken, adminToken, testProductId, createdOrderId;

const shippingAddress = {
  fullname: 'Nguyễn Test', phone: '0901234567',
  address: '123 Test St', city: 'Hải Phòng',
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/norda_test');

  const user = await User.create({
    name: 'Order Test User', email: 'order-test@test.com',
    password: 'Test@123456', role: 'customer', isVerified: true,
  });
  const loginRes = await request(app).post('/api/auth/login')
    .send({ email: 'order-test@test.com', password: 'Test@123456' });
  userToken = loginRes.body.access;

  // Create admin user for status update tests
  await User.create({
    name: 'Order Admin', email: 'order-admin@test.com',
    password: 'Admin@123456', role: 'admin', isVerified: true,
  });
  const adminLoginRes = await request(app).post('/api/auth/login')
    .send({ email: 'order-admin@test.com', password: 'Admin@123456' });
  adminToken = adminLoginRes.body.access;

  const cat = await Category.findOne() || await Category.create({ name: 'Cat', slug: 'cat' });
  const product = await Product.create({
    name: 'Order Test Product', price: 5000000,
    category: cat._id, stock: 50, status: 'active', sku: 'TEST-ORDER-001',
  });
  testProductId = product._id;
});

afterAll(async () => {
  await User.deleteMany({ email: { $in: ['order-test@test.com', 'order-admin@test.com'] } });
  await Order.deleteMany({ 'shippingAddress.fullname': 'Nguyễn Test' });
  await Product.deleteMany({ sku: 'TEST-ORDER-001' });
  await mongoose.connection.close();
});

describe('POST /api/orders', () => {
  it('should create an order', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ productId: testProductId.toString(), qty: 2 }],
        shippingAddress,
        paymentMethod: 'cod',
      });

    expect(res.status).toBe(201);
    expect(res.body.order.orderCode).toMatch(/^ND/);
    expect(res.body.order.total).toBe(10_000_000);
    createdOrderId = res.body.order._id;
  });

  it('should fail with empty items', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ items: [], shippingAddress, paymentMethod: 'cod' });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/orders — invalid product ID', () => {
  it('should fail with non-existent product ID', async () => {
    const fakeId = '000000000000000000000000';
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ productId: fakeId, qty: 1 }],
        shippingAddress,
        paymentMethod: 'cod',
      });

    expect(res.status).toBe(400);
  });

  it('should fail with malformed product ID', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ productId: 'not-a-valid-id', qty: 1 }],
        shippingAddress,
        paymentMethod: 'cod',
      });

    expect([400, 500]).toContain(res.status);
  });
});

describe('GET /api/orders/my', () => {
  it('should return my orders', async () => {
    const res = await request(app)
      .get('/api/orders/my')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.orders)).toBe(true);
    expect(res.body.orders.length).toBeGreaterThanOrEqual(1);
  });

  it('should fail without auth', async () => {
    const res = await request(app).get('/api/orders/my');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/orders/:id', () => {
  it('should get order by ID (owner)', async () => {
    if (!createdOrderId) return;
    const res = await request(app)
      .get(`/api/orders/${createdOrderId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.order._id).toBe(createdOrderId);
  });

  it('should get order by ID (admin)', async () => {
    if (!createdOrderId) return;
    const res = await request(app)
      .get(`/api/orders/${createdOrderId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 404 for non-existent order', async () => {
    const fakeId = '000000000000000000000000';
    const res = await request(app)
      .get(`/api/orders/${fakeId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(404);
  });

  it('should fail without auth', async () => {
    if (!createdOrderId) return;
    const res = await request(app).get(`/api/orders/${createdOrderId}`);
    expect(res.status).toBe(401);
  });
});

describe('PATCH /api/orders/:id/status — admin only', () => {
  it('should update order status (admin)', async () => {
    if (!createdOrderId) return;
    const res = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed', note: 'Đã xác nhận đơn hàng' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.order.status).toBe('confirmed');
  });

  it('should reject status update from customer', async () => {
    if (!createdOrderId) return;
    const res = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ status: 'shipped' });

    expect(res.status).toBe(403);
  });

  it('should reject status update without auth', async () => {
    if (!createdOrderId) return;
    const res = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .send({ status: 'shipped' });

    expect(res.status).toBe(401);
  });

  it('should return 404 for non-existent order', async () => {
    const fakeId = '000000000000000000000000';
    const res = await request(app)
      .patch(`/api/orders/${fakeId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });

    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/orders/:id/cancel', () => {
  let cancelOrderId;

  beforeAll(async () => {
    // Create a fresh order specifically for cancellation
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ productId: testProductId.toString(), qty: 1 }],
        shippingAddress,
        paymentMethod: 'cod',
      });
    cancelOrderId = res.body.order._id;
  });

  it('should cancel a pending order (owner)', async () => {
    if (!cancelOrderId) return;
    const res = await request(app)
      .patch(`/api/orders/${cancelOrderId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reason: 'Đổi ý' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.order.status).toBe('cancelled');
    expect(res.body.order.cancelReason).toBe('Đổi ý');
  });

  it('should not cancel an already cancelled order', async () => {
    if (!cancelOrderId) return;
    const res = await request(app)
      .patch(`/api/orders/${cancelOrderId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reason: 'Thử lại' });

    expect(res.status).toBe(400);
  });

  it('should fail without auth', async () => {
    if (!cancelOrderId) return;
    const res = await request(app)
      .patch(`/api/orders/${cancelOrderId}/cancel`)
      .send({ reason: 'No auth' });

    expect(res.status).toBe(401);
  });
});
