# 🔧 NORDA Backend API

> **Node.js + Express + MongoDB + Anthropic Claude**  
> REST API cho hệ thống bán hàng nội thất văn phòng NORDA

---

## 🚀 Cài đặt nhanh

```bash
# 1. Clone / copy thư mục norda-backend
cd norda-backend

# 2. Cài dependencies
npm install

# 3. Cấu hình môi trường
cp .env.example .env
# Chỉnh sửa .env với MongoDB URI và API keys thực

# 4. Seed dữ liệu mẫu
npm run seed

# 5. Chạy server
npm run dev       # Development (nodemon, hot reload)
npm start         # Production
```

**Yêu cầu:** Node.js 18+, MongoDB 6+

---

## 📡 API Endpoints

### Auth `/api/auth`
| Method | URL | Mô tả | Auth |
|--------|-----|-------|------|
| POST | `/register` | Đăng ký | ❌ |
| POST | `/login` | Đăng nhập → trả access + refresh token | ❌ |
| POST | `/refresh` | Làm mới access token | ❌ |
| POST | `/logout` | Đăng xuất (xóa refresh token) | ✅ |
| GET  | `/me` | Thông tin user hiện tại | ✅ |
| PUT  | `/me` | Cập nhật thông tin | ✅ |
| PUT  | `/change-password` | Đổi mật khẩu | ✅ |
| POST | `/forgot-password` | Gửi email reset | ❌ |
| PUT  | `/reset-password/:token` | Đặt lại mật khẩu | ❌ |

### Products `/api/products`
| Method | URL | Mô tả | Auth |
|--------|-----|-------|------|
| GET | `/` | Danh sách (filter, sort, paginate) | ❌ |
| GET | `/search?q=...` | Full-text search | ❌ |
| GET | `/featured` | Sản phẩm nổi bật | ❌ |
| GET | `/on-sale` | Đang giảm giá | ❌ |
| GET | `/new-arrivals` | Hàng mới về | ❌ |
| GET | `/:id` | Chi tiết (ID hoặc slug) | ❌ |
| POST | `/` | Thêm sản phẩm | 🔑 admin/staff |
| PUT | `/:id` | Sửa sản phẩm | 🔑 admin/staff |
| DELETE | `/:id` | Ẩn sản phẩm | 🔑 admin |
| PATCH | `/:id/stock` | Cập nhật tồn kho | 🔑 admin/staff |

**Query params cho GET /products:**
```
?cat=<categoryId>
&minPrice=5000000&maxPrice=50000000
&sort=-soldCount  (-price, createdAt, -ratingAvg)
&badge=new|sale|hot
&page=1&limit=12
&brand=NORDA
```

### Orders `/api/orders`
| Method | URL | Mô tả | Auth |
|--------|-----|-------|------|
| POST | `/` | Tạo đơn hàng (guest + user) | ❌ |
| GET | `/my` | Đơn hàng của tôi | ✅ |
| GET | `/:id` | Chi tiết đơn | ✅ |
| GET | `/` | Tất cả đơn hàng | 🔑 admin/staff |
| PATCH | `/:id/status` | Cập nhật trạng thái | 🔑 admin/staff |
| PATCH | `/:id/cancel` | Hủy đơn | ✅ |
| PATCH | `/:id/tracking` | Thêm mã vận đơn | 🔑 admin/staff |

**Body tạo đơn hàng:**
```json
{
  "items": [
    { "productId": "...", "qty": 2, "color": "Đen", "size": "160×80cm" }
  ],
  "shippingAddress": {
    "fullname": "Nguyễn Văn A",
    "phone": "0901234567",
    "address": "120 Lê Lợi",
    "district": "Hồng Bàng",
    "city": "Hải Phòng",
    "note": "Giao buổi sáng"
  },
  "paymentMethod": "cod",
  "couponCode": "NORDA25",
  "isInstallRequired": true
}
```

### AI `/api/ai`
| Method | URL | Mô tả |
|--------|-----|-------|
| POST | `/chat` | Chatbot bán hàng (tự động load sản phẩm từ DB) |
| POST | `/analyze-product` | AI nhập sản phẩm → JSON đầy đủ |
| POST | `/seo` | AI phân tích SEO theo keyword |
| POST | `/analytics` | AI phân tích kinh doanh (dữ liệu thực từ DB) |
| POST | `/write-content` | AI viết nội dung (meta, desc, tags, name) |
| POST | `/suggest-price` | AI gợi ý giá theo thị trường |

**Ví dụ gọi chatbot:**
```js
const res = await fetch('/api/ai/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sessionId: 'session_abc123',
    messages: [
      { role: 'user', content: 'Tôi cần ghế văn phòng tốt cho sức khỏe, ngân sách 15 triệu' }
    ]
  })
});
const { reply } = await res.json();
```

### Dashboard `/api/dashboard` 🔑 admin/staff
| URL | Mô tả |
|-----|-------|
| GET `/stats` | Stats tổng quan (revenue, orders, customers, low stock) |
| GET `/revenue` | Doanh thu 12 tháng |
| GET `/top-products` | Top 10 bán chạy |
| GET `/recent-orders` | 20 đơn hàng gần nhất |
| GET `/low-stock` | Sản phẩm sắp hết hàng |

---

## 🔐 Authentication

Sử dụng **JWT Bearer Token**:
```
Authorization: Bearer <access_token>
```

**Access token:** hết hạn sau 7 ngày  
**Refresh token:** hết hạn sau 30 ngày  

```js
// Tự động refresh khi gặp 401
async function apiCall(url, options = {}) {
  let res = await fetch(url, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${localStorage.getItem('access')}` }
  });
  if (res.status === 401) {
    const { access } = await (await fetch('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: localStorage.getItem('refresh') }),
      headers: { 'Content-Type': 'application/json' }
    })).json();
    localStorage.setItem('access', access);
    res = await fetch(url, { ...options, headers: { Authorization: `Bearer ${access}` } });
  }
  return res.json();
}
```

---

## 📦 Cấu trúc thư mục

```
norda-backend/
├── src/
│   ├── server.js            # Entry point
│   ├── app.js               # Express setup, middleware, routes
│   ├── models/index.js      # Tất cả Mongoose models
│   ├── controllers/index.js # Tất cả business logic
│   ├── routes/index.js      # Route definitions
│   ├── middleware/
│   │   └── index.js         # auth, errorHandler, validator
│   └── utils/
│       └── index.js         # db, logger, AppError, seed
├── uploads/                 # Temporary upload dir
├── logs/                    # Winston log files
├── package.json
├── .env.example
└── README.md
```

---

## 🛢️ Database Schema

### Order Status Flow
```
pending → confirmed → processing → shipped → delivered → done
                                          ↘ cancelled
```

### User Tier Thresholds
| Tier | Chi tiêu tích lũy |
|------|------------------|
| New | < 5 triệu |
| Regular | 5–50 triệu |
| Silver | 50–100 triệu |
| Gold | 100–200 triệu |
| VIP | ≥ 200 triệu |

---

## 🔗 Kết nối Frontend

Thay URL gọi API trong frontend HTML:
```js
const API_BASE = 'http://localhost:5000/api';

// Ví dụ: load products
const { products } = await fetch(`${API_BASE}/products?limit=12&sort=-soldCount`).then(r => r.json());

// Ví dụ: tạo đơn hàng
const { order } = await fetch(`${API_BASE}/orders`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify(orderData),
}).then(r => r.json());
```

---

*NORDA Backend v1.0 — Node.js + Express + MongoDB + Claude AI*
