// tests/auth.test.js — Auth API Tests
'use strict';
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { User } = require('../src/models');

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/norda_test');
});

afterAll(async () => {
  await User.deleteMany({ email: /@test\.com$/ });
  await mongoose.connection.close();
});

describe('POST /api/auth/register', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@test.com', password: 'Test@123456' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.access).toBeDefined();
    expect(res.body.user.email).toBe('test@test.com');
    expect(res.body.user.password).toBeUndefined();
  });

  it('should fail with duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test2', email: 'test@test.com', password: 'Test@123456' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should fail with invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test3', email: 'not-an-email', password: 'Test@123456' });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('should login successfully', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'Test@123456' });

    expect(res.status).toBe(200);
    expect(res.body.access).toBeDefined();
    expect(res.body.refresh).toBeDefined();
  });

  it('should fail with wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/register — missing fields', () => {
  it('should fail without name', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'noname@test.com', password: 'Test@123456' });

    expect(res.status).toBe(400);
  });

  it('should fail without email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'No Email', password: 'Test@123456' });

    expect(res.status).toBe(400);
  });

  it('should fail without password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'No Pass', email: 'nopass@test.com' });

    expect(res.status).toBe(400);
  });

  it('should fail with empty body', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({});

    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login — non-existent email', () => {
  it('should fail with non-existent email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'doesnotexist@test.com', password: 'Test@123456' });

    expect(res.status).toBe(401);
  });

  it('should fail with missing email and password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({});

    expect(res.status).toBe(400);
  });
});

describe('PUT /api/auth/change-password', () => {
  let token;
  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'Test@123456' });
    token = res.body.access;
  });

  it('should change password successfully', async () => {
    const res = await request(app)
      .put('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'Test@123456', newPassword: 'NewPass@123456' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.access).toBeDefined();
  });

  it('should fail with wrong current password', async () => {
    // Re-login with the new password to get a valid token
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'NewPass@123456' });
    const freshToken = loginRes.body.access;

    const res = await request(app)
      .put('/api/auth/change-password')
      .set('Authorization', `Bearer ${freshToken}`)
      .send({ currentPassword: 'WrongPassword123', newPassword: 'Another@123456' });

    expect(res.status).toBe(401);
  });

  it('should fail without auth token', async () => {
    const res = await request(app)
      .put('/api/auth/change-password')
      .send({ currentPassword: 'NewPass@123456', newPassword: 'Another@123456' });

    expect(res.status).toBe(401);
  });

  // Restore original password for other tests
  afterAll(async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'NewPass@123456' });
    if (loginRes.body.access) {
      await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${loginRes.body.access}`)
        .send({ currentPassword: 'NewPass@123456', newPassword: 'Test@123456' });
    }
  });
});

describe('POST /api/auth/refresh', () => {
  let refreshToken;
  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'Test@123456' });
    refreshToken = res.body.refresh;
  });

  it('should refresh tokens successfully', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.access).toBeDefined();
    expect(res.body.refresh).toBeDefined();
  });

  it('should fail without refresh token', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({});

    expect(res.status).toBe(401);
  });

  it('should fail with invalid refresh token', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: 'invalid.token.here' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  let token;
  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'Test@123456' });
    token = res.body.access;
  });

  it('should return current user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('test@test.com');
  });

  it('should fail without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('should fail with invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.status).toBe(401);
  });
});
