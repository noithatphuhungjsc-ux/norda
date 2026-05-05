# 🪑 NORDA Interior — Tài liệu dự án đầy đủ

> **Hệ thống bán hàng nội thất văn phòng cao cấp**  
> Full-stack: Vanilla HTML/CSS/JS + Node.js + Express + MongoDB + Anthropic Claude AI

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-green.svg)](https://mongodb.com)
[![Claude AI](https://img.shields.io/badge/Claude-Sonnet_4.5-purple.svg)](https://anthropic.com)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📋 Mục lục

1. [Tổng quan hệ thống](#1-tổng-quan-hệ-thống)
2. [Kiến trúc & Sơ đồ](#2-kiến-trúc--sơ-đồ)
3. [Cấu trúc thư mục](#3-cấu-trúc-thư-mục)
4. [Cài đặt & Chạy dự án](#4-cài-đặt--chạy-dự-án)
5. [3 Color Schemes](#5-3-color-schemes)
6. [Frontend — Trang & Tính năng](#6-frontend--trang--tính-năng)
7. [Admin Dashboard](#7-admin-dashboard)
8. [AI Product Entry](#8-ai-product-entry)
9. [Backend API — Endpoints](#9-backend-api--endpoints)
10. [Database Schema](#10-database-schema)
11. [AI Integration — Anthropic Claude](#11-ai-integration--anthropic-claude)
12. [Email Service](#12-email-service)
13. [Deploy Production](#13-deploy-production)
14. [Environment Variables](#14-environment-variables)
15. [Tùy chỉnh dữ liệu](#15-tùy-chỉnh-dữ-liệu)
16. [Chatbot — Đào tạo & Kịch bản](#16-chatbot--đào-tạo--kịch-bản)
17. [Testing](#17-testing)
18. [Roadmap](#18-roadmap)
19. [Tech Stack](#19-tech-stack)
20. [Hỗ trợ & Liên hệ](#20-hỗ-trợ--liên-hệ)

---

## 1. Tổng quan hệ thống

NORDA Interior là hệ thống thương mại điện tử chuyên về **nội thất văn phòng cao cấp**, bao gồm 3 module chính:

```
┌─────────────────────────────────────────────────────────┐
│                    NORDA INTERIOR SYSTEM                │
├──────────────┬─────────────────┬───────────────────────┤
│  🛍️  STORE   │  ⚙️  ADMIN      │  📦 PRODUCT ENTRY     │
│  (Khách hàng)│  (Quản trị)     │  (Nhập SP bằng AI)    │
├──────────────┴─────────────────┴───────────────────────┤
│              🤖 ANTHROPIC CLAUDE AI                     │
│    Chatbot · Analytics · Product · SEO · Email         │
├─────────────────────────────────────────────────────────┤
│         🔧 BACKEND — Node.js + Express + MongoDB        │
│  Auth · Products · Orders · Cart · Payment · Upload    │
└─────────────────────────────────────────────────────────┘
```

### Tính năng nổi bật

| Module | Tính năng |
|--------|-----------|
| **Store** | 8 trang SPA, Flash sale countdown, Filter/Sort, Cart, Checkout |
| **Admin** | Dashboard realtime, CRUD đơn hàng, Quản lý kho, AI Analytics |
| **AI Chatbot** | 12 kịch bản đào tạo + Claude API fallback, gợi ý sản phẩm |
| **AI Product Entry** | 5 chế độ nhập, điền form tự động, SEO analyzer |
| **SEO Tab** | Keyword research, 4-platform preview, Schema JSON-LD |
| **Email** | 6 template: đặt hàng, cập nhật trạng thái, reset mật khẩu... |
| **3 Themes** | Walnut 🟤 · Midnight 🔵 · Sage 🌿 — switch real-time |
| **Deploy** | Docker + Nginx + SSL ready |

---

## 2. Kiến trúc & Sơ đồ

### Luồng dữ liệu tổng thể

```
Browser (HTML/CSS/JS)
    │
    ├── js/api.js          ─── Token refresh tự động
    │       │                  Fallback offline mode
    │       ▼
    │   Backend API :5000
    │       │
    │       ├── /api/auth        JWT auth
    │       ├── /api/products    CRUD + search
    │       ├── /api/orders      Lifecycle management
    │       ├── /api/cart        Server-side cart
    │       ├── /api/ai          Claude API calls
    │       ├── /api/upload      Multer + Cloudinary
    │       └── /api/payment     VNPay HMAC-SHA512
    │               │
    │       MongoDB :27017
    │       (8 Collections)
    │
    ├── js/store.js        ─── Cart, Router, Wishlist
    ├── js/admin.js        ─── Dashboard, Orders, AI Panel
    ├── js/data.js         ─── Local data (offline fallback)
    └── js/themes.js       ─── Theme switcher
```

### Request lifecycle

```
Client Request
    │
    ▼
Nginx (port 80/443)
    │  Rate limit, gzip, cache, SSL
    ▼
Express App
    │
    ├── Helmet (security headers)
    ├── CORS (whitelist)
    ├── Rate Limiter (300 req/15min)
    ├── Morgan (logging)
    │
    ▼
Route Handler
    │
    ├── middleware/auth.js      (JWT verify)
    ├── middleware/validate.js  (express-validator)
    │
    ▼
Controller (catchAsync wrapper)
    │
    ├── Mongoose Models
    ├── Anthropic SDK (AI routes)
    ├── Nodemailer (email)
    │
    ▼
Response JSON
```

### Order status flow

```
pending ──▶ confirmed ──▶ processing ──▶ shipped ──▶ delivered ──▶ done
                                                          │
                                                     cancelled ◀──┘
                                                  (từ pending/confirmed)
```

---

## 3. Cấu trúc thư mục

```
norda-project/                      ← Frontend
│
├── index.html                      ← Store (8 trang SPA)
├── admin.html                      ← Admin Dashboard (8 modules)
├── product-entry.html              ← AI Product Entry + SEO Tab
│
├── css/
│   ├── theme-walnut.css            ← 🟤 Walnut: Sang trọng, ấm áp
│   ├── theme-midnight.css          ← 🔵 Midnight: Hiện đại, tech
│   └── theme-sage.css              ← 🌿 Sage: Tự nhiên, eco
│
├── js/
│   ├── api.js                      ← Frontend-Backend connector (375 lines)
│   ├── store.js                    ← Cart, Router, ProductCard (380 lines)
│   ├── admin.js                    ← Dashboard logic (579 lines)
│   ├── data.js                     ← Data layer + offline fallback (533 lines)
│   └── themes.js                   ← Theme switcher utility (187 lines)
│
├── README.md                       ← Tài liệu frontend
├── .gitignore
└── .env.example

norda-backend/                      ← Backend API
│
├── src/
│   ├── server.js                   ← Entry point + graceful shutdown
│   ├── app.js                      ← Express setup, middleware, routes
│   │
│   ├── models/
│   │   └── index.js                ← 8 Mongoose models
│   │
│   ├── controllers/
│   │   └── index.js                ← Business logic (~1000 lines)
│   │
│   ├── routes/
│   │   ├── index.js                ← Route definitions (12 groups)
│   │   ├── auth.js, products.js... ← Individual route files
│   │
│   ├── middleware/
│   │   ├── auth.js                 ← JWT protect, restrictTo, optionalAuth
│   │   ├── errorHandler.js         ← Mongoose/JWT error handling
│   │   ├── notFound.js             ← 404 handler
│   │   └── validate.js             ← express-validator schemas
│   │
│   ├── utils/
│   │   ├── AppError.js             ← Custom error class
│   │   ├── catchAsync.js           ← Async wrapper
│   │   ├── db.js                   ← MongoDB connection
│   │   ├── logger.js               ← Winston logger
│   │   └── seed.js                 ← Database seeder
│   │
│   └── services/
│       └── email.js                ← 6 Nodemailer templates
│
├── tests/
│   ├── auth.test.js                ← 7 tests
│   ├── products.test.js            ← 6 tests
│   └── orders.test.js              ← 3 tests
│
├── Dockerfile                      ← Multi-stage Node 20 Alpine
├── docker-compose.yml              ← Node + MongoDB + Nginx
├── nginx.conf                      ← Reverse proxy + SSL + gzip
├── jest.config.js
├── package.json                    ← 17 dependencies
├── .gitignore
├── .env.example
└── README.md
```

---

## 4. Cài đặt & Chạy dự án

### Yêu cầu hệ thống

| Công cụ | Phiên bản |
|---------|-----------|
| Node.js | >= 18.0.0 |
| MongoDB | >= 6.0 |
| npm | >= 9.0 |
| Docker (optional) | >= 24.0 |

### Option A — Chạy nhanh (Chỉ frontend, không cần server)

```bash
# 1. Giải nén norda-project.zip
# 2. Mở trực tiếp trong trình duyệt
open norda-project/index.html

# Hoặc dùng VS Code Live Server (F5)
# Hoặc:
npx serve norda-project/
```

> Chạy theo cách này: dữ liệu hardcoded, AI chatbot gọi trực tiếp Anthropic API từ browser.

---

### Option B — Full-stack (Frontend + Backend)

```bash
# ── Bước 1: Setup Backend ─────────────────────────────
cd norda-backend
npm install

# ── Bước 2: Cấu hình môi trường ────────────────────────
cp .env.example .env
# Mở .env và điền:
#   MONGO_URI=mongodb://localhost:27017/norda
#   ANTHROPIC_API_KEY=sk-ant-...
#   JWT_SECRET=your_strong_random_secret_here

# ── Bước 3: Seed dữ liệu mẫu ───────────────────────────
npm run seed
# Output:
#   ✅ Admin:   admin@norda.vn   / Admin@123456
#   ✅ Demo:    demo@norda.vn    / Demo@123456
#   ✅ 4 categories, 4 products, 3 coupons

# ── Bước 4: Khởi động server ────────────────────────────
npm run dev    # Development (hot reload)
# Server: http://localhost:5000
# Docs:   http://localhost:5000/api/docs
# Health: http://localhost:5000/api/health

# ── Bước 5: Kết nối frontend ────────────────────────────
# Trong index.html, bỏ comment phần External JS:
#   <script src="js/data.js"></script>
#   <script src="js/api.js"></script>
#   <script src="js/store.js"></script>
#
# Và đổi config:
#   window.NORDA_USE_BACKEND = true;
#   window.NORDA_API_BASE = 'http://localhost:5000/api';
```

---

### Option C — Docker (Production-ready)

```bash
cd norda-backend

# Tạo file .env từ template
cp .env.example .env
# Điền: ANTHROPIC_API_KEY, JWT_SECRET, JWT_REFRESH_SECRET

# Khởi động tất cả services
docker-compose up -d

# Xem logs
docker-compose logs -f api

# Seed database
docker-compose exec api npm run seed

# Dừng
docker-compose down
```

**Services Docker:**
- `norda_mongo`  — MongoDB :27017
- `norda_api`    — Node.js API :5000
- `norda_nginx`  — Nginx :80/:443

---

## 5. 3 Color Schemes

### Áp dụng theme

```html
<!-- Thêm vào <head> trong HTML, chọn 1 trong 3 -->
<link id="norda-theme-css" rel="stylesheet" href="css/theme-walnut.css">
```

```javascript
// Switch real-time bằng JavaScript
applyTheme('walnut');    // 🟤 Sang trọng
applyTheme('midnight');  // 🔵 Hiện đại
applyTheme('sage');      // 🌿 Tự nhiên

// Hoặc inject UI switcher vào trang
injectThemeSwitcher();
```

---

### 🟤 Theme Walnut — Sang trọng & Ấm áp

> **Mood:** Premium, Trustworthy, Warm luxury  
> **Font:** Playfair Display (headings) + Be Vietnam Pro (body)  
> **Best for:** Thương hiệu cao cấp, B2B, doanh nghiệp lớn

```css
--primary:    #C17D3C   /* Walnut amber */
--bg:         #F8F7F4   /* Warm off-white */
--charcoal:   #1A1A18   /* Deep charcoal */
--font-display: 'Playfair Display', serif
--font-body:    'Be Vietnam Pro', sans-serif
```

---

### 🔵 Theme Midnight — Hiện đại & Tech-forward

> **Mood:** Bold, Innovative, Professional Dark  
> **Font:** Inter (toàn bộ)  
> **Best for:** Startup công nghệ, thế hệ trẻ, fintech

```css
--primary:    #3B82F6   /* Electric blue */
--bg:         #F0F4F8   /* Cool light gray */
--charcoal:   #0F1729   /* Deep midnight */
--font-display: 'Inter', sans-serif
--font-body:    'Inter', sans-serif
/* Admin dark: --adm-bg: #020817 (near-black) */
```

---

### 🌿 Theme Sage — Tự nhiên & Bền vững

> **Mood:** Eco-conscious, Calm, Organic  
> **Font:** Lora (headings) + Source Sans 3 (body)  
> **Best for:** Thương hiệu gỗ tự nhiên, wellness, eco-friendly

```css
--primary:    #4D7C5F   /* Forest sage */
--bg:         #F6F7F4   /* Nature off-white */
--charcoal:   #1C2219   /* Forest dark */
--font-display: 'Lora', serif
--font-body:    'Source Sans 3', sans-serif
/* Exclusive: --bark: #8B6347, --moss: #6A8F5A, --linen: #E8E4DC */
```

---

## 6. Frontend — Trang & Tính năng

### Store (index.html) — 8 trang SPA

| Route (hash) | Trang | Tính năng chính |
|---|---|---|
| `#home` | Trang chủ | Hero banner, Flash sale + countdown, 5 danh mục, Best sellers tabs, Promo strip, New arrivals |
| `#products` | Danh sách SP | Sidebar filter (cat/price/rating/brand), Grid/List view, Sort 5 kiểu, Pagination |
| `#detail/:id` | Chi tiết SP | Gallery 4 ảnh, Chọn màu/size, Qty, Add to cart, Buy now, 4 policies, Tabs mô tả/specs/reviews |
| `#cart` | Giỏ hàng | Qty update, Remove, Coupon code input, Free ship indicator, Summary |
| `#checkout` | Thanh toán | 3 bước form, 4 payment methods, Order preview, Coupon apply |
| `#success` | Đặt hàng xong | Order code, ETA, CTA tiếp tục |
| `#about` | Về NORDA | Milestones, Stats, Story |
| `#contact` | Liên hệ | Contact form, 3 showrooms, Map |

### Navigation & Router

```javascript
// Hash-based SPA routing (js/store.js)
Router.on('home',     renderHome);
Router.on('products', renderShop);
Router.on('detail',   (id) => renderDetail(id));
Router.on('cart',     renderCart);

// Navigate programmatically
Router.navigate('detail', productId);
Router.navigate('products');
```

### Cart Manager

```javascript
// Local storage + backend sync (js/store.js)
Cart.add(product, qty, color, size);   // Thêm sản phẩm
Cart.update(id, qty, color, size);     // Cập nhật số lượng
Cart.remove(id, color, size);          // Xóa 1 sản phẩm
Cart.clear();                          // Xóa tất cả
Cart.getCount();                       // Tổng số lượng
Cart.getTotal();                       // Tổng tiền (VND)
Cart.getItems();                       // Array sản phẩm

// Sync với backend sau đăng nhập
Cart.syncFromBackend();
```

### AI Chatbot

- **12 kịch bản** đào tạo sẵn: chào hỏi, bàn, ghế, sofa, tủ, giá, giao hàng, bảo hành, khuyến mãi, tư vấn, trả góp, showroom
- **Trigger matching**: regex keywords `|` separated
- **Quick replies**: gợi ý câu hỏi tiếp theo
- **Product cards**: gợi ý sản phẩm trực tiếp trong chat có ảnh + giá
- **Claude API fallback**: khi không khớp kịch bản → gọi `claude-sonnet-4-5`
- **Session logging**: lưu lịch sử vào MongoDB `ChatLog` collection

---

## 7. Admin Dashboard

### admin.html — 8 modules

| Module | Mô tả |
|---|---|
| **📊 Dashboard** | Revenue chart 12 tháng, Donut chart danh mục, Stock alerts, Top products, Recent orders |
| **🤖 AI Analytics** | Chat với Claude Sonnet phân tích dữ liệu thực từ MongoDB |
| **📦 Đơn hàng** | Filter theo status, Full CRUD, Update status + email notification |
| **🛍️ Sản phẩm** | Table + product image, Stock status badge, Edit/Clone/Delete |
| **👥 Khách hàng** | VIP/Gold/Silver/New tiers, Total spend, Last login |
| **🏭 Kho hàng** | Stock level, Warning threshold, Nhập kho inline |
| **💬 Chatbot Training** | Script editor (trigger → response), Live test panel, Thống kê |
| **⚙️ Cài đặt** | Store info, AI model selector, Tone config, Temperature slider |

### Kết nối Admin với Backend

```javascript
// Trong admin.html, uncomment External JS block:
// <script src="js/data.js"></script>
// <script src="js/api.js"></script>
// <script src="js/admin.js"></script>

// admin.js tự động gọi API khi có backend:
async function loadDashboard() {
  const data = await window.NordaAPI.Dashboard.stats();
  renderDashboardStats(data.stats);
}
```

---

## 8. AI Product Entry

### product-entry.html — 5 chế độ nhập

| Chế độ | Cách dùng | AI làm gì |
|---|---|---|
| **✍️ Mô tả tự nhiên** | Nhập text tự do | Điền 100% form (25 fields) |
| **🔗 Từ URL** | Dán link nhà cung cấp | Đọc trang web, trích xuất thông tin |
| **🖼️ Từ hình ảnh** | Upload ảnh sản phẩm | Nhận diện và điền thông tin |
| **📋 Nhân bản** | Chọn SP có sẵn + mô tả thay đổi | Tạo SP mới với điều chỉnh |
| **⌨️ Thủ công** | Form truyền thống | AI gợi ý từng field |

### 25 fields AI tự điền

```json
{
  "name": "Tên chuẩn SEO 50-70 ký tự",
  "slug": "url-slug",
  "categorySlug": "ban-lam-viec|ghe-van-phong|...",
  "brand": "NORDA Executive|NORDA Ergonomics|...",
  "sku": "NORDA-XXXX",
  "badge": "new|sale|hot|null",
  "shortDesc": "100-120 ký tự",
  "description": "200-300 ký tự",
  "price": 15000000,
  "oldPrice": null,
  "costPrice": 8000000,
  "material": "Chất liệu chi tiết",
  "warranty": "3 năm",
  "origin": "Việt Nam",
  "weight": 18,
  "sizes": ["Tiêu chuẩn", "XL"],
  "colors": [{"name": "Đen", "hex": "#1A1A18"}],
  "tags": ["tag1", "...", "tag8"],
  "metaTitle": "50-60 ký tự",
  "metaDesc": "140-155 ký tự",
  "stock": 30,
  "minStock": 8,
  "qualityScore": {"name": 85, "description": 78, ...},
  "suggestions": [{"icon": "📸", "title": "...", "desc": "..."}]
}
```

### SEO Tab — đầy đủ

- **Keyword research**: volume/tháng, độ khó, CPC, intent (mua/tìm/so sánh)
- **Meta editor**: title + description với thanh đo độ dài màu (xanh = tối ưu)
- **4-platform preview**: Google Desktop · Facebook OG · Zalo · Mobile
- **SEO Checklist**: 10 tiêu chí tự động kiểm tra
- **Competitor analysis**: Top 3 đối thủ + điểm mạnh
- **Schema JSON-LD**: Product · FAQ · Breadcrumb — tự động generate
- **Internal linking**: AI gợi ý 4+ internal links
- **Content editor**: Mật độ từ khóa, heading tags, FAQ/CTA insertion

---

## 9. Backend API — Endpoints

**Base URL:** `http://localhost:5000/api`

### Authentication `/auth`

```
POST   /auth/register           Đăng ký tài khoản mới
POST   /auth/login              Đăng nhập → trả access + refresh token
POST   /auth/refresh            Làm mới access token
POST   /auth/logout     🔒      Đăng xuất (xóa refresh token)
GET    /auth/me         🔒      Thông tin user hiện tại
PUT    /auth/me         🔒      Cập nhật thông tin cá nhân
PUT    /auth/change-password 🔒 Đổi mật khẩu
POST   /auth/forgot-password    Gửi email link reset mật khẩu
PUT    /auth/reset-password/:token  Đặt lại mật khẩu
```

### Products `/products`

```
GET    /products                Danh sách (filter, sort, paginate)
GET    /products/search?q=      Full-text search (MongoDB text index)
GET    /products/featured       Sản phẩm nổi bật (isFeatured=true)
GET    /products/on-sale        Đang giảm giá (oldPrice != null)
GET    /products/new-arrivals   Hàng mới về (badge=new)
GET    /products/:id            Chi tiết (ID hoặc slug)
POST   /products        🔑      Thêm sản phẩm (admin/staff)
PUT    /products/:id    🔑      Sửa sản phẩm
DELETE /products/:id    🔑      Ẩn sản phẩm (admin only)
PATCH  /products/:id/stock 🔑  Cập nhật tồn kho
```

**Query params cho GET /products:**
```
?cat=<categoryId>
&minPrice=5000000&maxPrice=50000000
&sort=-soldCount  (options: price, -price, createdAt, -createdAt, -ratingAvg)
&badge=new|sale|hot
&status=active|draft|hidden
&brand=NORDA
&page=1&limit=12
```

### Orders `/orders`

```
POST   /orders                  Tạo đơn hàng (guest + user)
GET    /orders          🔑👑    Tất cả đơn (admin/staff)
GET    /orders/my       🔒      Đơn hàng của tôi
GET    /orders/:id      🔒      Chi tiết đơn (chủ đơn hoặc admin)
PATCH  /orders/:id/status 🔑   Cập nhật trạng thái
PATCH  /orders/:id/cancel 🔒   Hủy đơn (pending/confirmed only)
PATCH  /orders/:id/tracking 🔑 Thêm mã vận đơn
```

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

### AI `/ai` 🔒

```
POST   /ai/chat             Chatbot bán hàng (auto-load products từ DB)
POST   /ai/analyze-product  Nhập SP → JSON 25 fields (admin/staff)
POST   /ai/seo              SEO analyzer theo keyword (admin/staff)
POST   /ai/analytics        Phân tích kinh doanh dữ liệu thực (admin)
POST   /ai/write-content    Viết meta/desc/tags/name (admin/staff)
POST   /ai/suggest-price    Gợi ý giá theo thị trường (admin/staff)
```

### Dashboard `/dashboard` 🔑

```
GET    /dashboard/stats         Revenue, orders, customers, low stock
GET    /dashboard/revenue       Doanh thu 12 tháng gần nhất
GET    /dashboard/top-products  Top 10 bán chạy
GET    /dashboard/recent-orders 20 đơn hàng gần nhất
GET    /dashboard/low-stock     SP tồn kho thấp hơn ngưỡng
```

### Các route khác

```
/categories    CRUD danh mục
/users         Quản lý user (admin)
/cart          Server-side cart
/reviews       Đánh giá sản phẩm
/coupons       Mã giảm giá + validate
/upload        Upload ảnh (Multer + Cloudinary)
/payment       VNPay create URL + callback + IPN
```

**Chú thích:**
- 🔒 = Cần đăng nhập (Bearer token)
- 🔑 = Cần quyền admin/staff
- 👑 = Chỉ admin

---

## 10. Database Schema

### 8 Collections MongoDB

#### User
```javascript
{
  name, email, password (bcrypt), phone, avatar,
  role: 'customer|staff|admin',
  tier: 'new|regular|silver|gold|vip',
  addresses: [{ label, fullname, phone, address, district, city, isDefault }],
  totalSpend, totalOrders,    // tự động cập nhật khi đặt hàng
  isActive, isVerified,
  refreshToken,               // JWT refresh (select: false)
  resetPasswordToken, resetPasswordExpire,
  lastLogin,
  timestamps
}
```

#### Product
```javascript
{
  name, slug (auto), shortDesc, description,
  brand, sku (unique), category (ref Category),
  images: [{ url, publicId, isMain, alt }],
  price, oldPrice, costPrice (select: false — ẩn với khách),
  badge: 'new|sale|hot|null',
  status: 'active|draft|hidden|out_of_stock',
  colors: [{ name, hex, image }],
  sizes: [String],
  material, warranty, origin, weight, dimensions,
  stock, minStock, soldCount,
  metaTitle, metaDesc, metaOgTitle, metaOgDesc, canonical,
  h1Tag, h2Tags, tags, schema (JSON-LD),
  ratingAvg, ratingCount,   // tự động cập nhật từ Reviews
  isFeatured,
  timestamps
}
```

#### Order
```javascript
{
  orderCode (auto: NDYYYYMMxxxxx),
  user (ref, nullable — guest order),
  guestInfo: { name, phone, email },
  items: [{ product, name, image, price, qty, color, size, total }],
  shippingAddress: { fullname, phone, address, district, city, note },
  subtotal, shippingFee, discount, total,
  coupon (ref), couponCode,
  paymentMethod: 'cod|bank_transfer|vnpay|momo|credit_card',
  paymentStatus: 'pending|paid|failed|refunded',
  paymentRef, paidAt,
  status: 'pending|confirmed|processing|shipped|delivered|done|cancelled',
  statusHistory: [{ status, note, updatedBy, updatedAt }],
  trackingCode, carrier,
  isInstallRequired, installedAt,
  timestamps
}
```

#### Coupon
```javascript
{
  code (uppercase unique), type: 'percent|fixed', value,
  minOrderValue, maxDiscount, usageLimit, usedCount,
  userLimit,    // mỗi user dùng tối đa N lần
  startDate, endDate, isActive,
  applicableCategories,
  description,
  methods: isValid(), calcDiscount(orderTotal)
}
```

#### Các collection khác
- **Category**: name, slug, description, image, icon, parent, order, productCount
- **Review**: product, user, order, rating, title, comment, images, isVerified, helpful
- **Cart**: user (unique), items[{ product, qty, color, size }]
- **ChatLog**: sessionId, user, messages[], resolved, satisfaction, leadCaptured

### User Tier Thresholds

| Tier | Chi tiêu tích lũy | Màu badge |
|------|------------------|-----------|
| 🆕 New | < 5 triệu ₫ | Gray |
| 🟡 Regular | 5 – 50 triệu ₫ | Yellow |
| 🥈 Silver | 50 – 100 triệu ₫ | Silver |
| 🥇 Gold | 100 – 200 triệu ₫ | Gold |
| 💎 VIP | ≥ 200 triệu ₫ | Purple |

---

## 11. AI Integration — Anthropic Claude

### Model sử dụng

Tất cả AI features đều dùng **`claude-sonnet-4-5`** — cân bằng tốc độ và chất lượng.

### Cấu hình trong controllers

```javascript
// src/controllers/index.js
const getAnthropicClient = () =>
  new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Gọi API chuẩn
const response = await getAnthropicClient().messages.create({
  model:      'claude-sonnet-4-5',
  max_tokens: 800,
  system:     SYSTEM_PROMPT,
  messages:   conversationHistory,
});
const text = response.content[0].text;
```

### System Prompts chuẩn

#### Chatbot bán hàng
```
Bạn là NORDA Assistant — chuyên gia tư vấn nội thất văn phòng.

DANH MỤC SẢN PHẨM: [auto-loaded từ DB]
CHÍNH SÁCH: Miễn ship từ 5 triệu, bảo hành 2-5 năm, đổi trả 30 ngày
KHUYẾN MÃI: NORDA25 giảm 25%, trả góp 0%

HƯỚNG DẪN:
- Trả lời thân thiện, ngắn gọn, tiếng Việt
- Luôn gợi ý 1-3 sản phẩm cụ thể
- Tạo urgency khi phù hợp
- CTA: số hotline hoặc đặt hàng ngay
```

#### AI Analytics (Admin)
```
Bạn là AI Business Analyst của NORDA Interior.

DỮ LIỆU THỰC (lấy từ MongoDB):
- Revenue tháng này: {revenue}
- Số đơn hàng: {orders}
- Top products: {topProducts}
- Low stock items: {lowStock}

Phân tích chuyên sâu, đưa ra insights cụ thể, actionable. Tiếng Việt.
```

#### AI Product Entry
```
Phân tích mô tả sản phẩm và trả về JSON với 25 fields.
Chỉ trả về JSON thuần, không markdown, không comment.
```

### Rate limiting cho AI routes
```javascript
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,   // 1 phút
  max: 20,               // 20 request/phút
  message: 'Quá nhiều AI requests. Chờ 1 phút.',
});
app.use('/api/ai', aiLimiter);
```

---

## 12. Email Service

### 6 Template email (src/services/email.js)

| Function | Khi nào gửi | Người nhận |
|---|---|---|
| `sendWelcome(user)` | Sau đăng ký | Khách hàng mới |
| `sendOrderConfirmation(order, user)` | Sau đặt hàng | Khách hàng |
| `sendOrderStatusUpdate(order, user)` | confirmed/shipped/done | Khách hàng |
| `sendPasswordReset(user, token)` | Forgot password | User |
| `sendLowStockAlert(products)` | Stock < minStock | Admin email |
| `sendMail({ to, subject, html })` | Generic | Bất kỳ |

### Cấu hình SMTP

```env
# Gmail App Password (khuyến nghị)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=xxxx-xxxx-xxxx-xxxx   # App Password (không phải password chính)
EMAIL_FROM=NORDA Interior <no-reply@norda.vn>
ADMIN_EMAIL=admin@norda.vn
```

> **Lấy Gmail App Password:**  
> Google Account → Security → 2-Step Verification → App passwords

### Email không bắt buộc khi dev

```javascript
// email.js tự động skip nếu SMTP chưa cấu hình
if (!process.env.SMTP_USER) {
  logger.warn(`[Email] SMTP chưa cấu hình — Bỏ qua gửi email`);
  return { skipped: true };
}
```

---

## 13. Deploy Production

### Chuẩn bị VPS (Ubuntu 22.04)

```bash
# Cài đặt Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Clone/upload project
scp -r norda-backend/ user@your-vps:/opt/norda/

# Cấu hình .env
cd /opt/norda/norda-backend
cp .env.example .env
nano .env
# Điền: ANTHROPIC_API_KEY, JWT_SECRET, MONGO_URI production, SMTP_*

# Khởi động
docker-compose up -d

# Seed lần đầu
docker-compose exec api npm run seed
```

### Cấu hình domain + SSL

```bash
# Cài certbot
sudo apt install certbot python3-certbot-nginx

# Tạo SSL cert (thay norda.vn bằng domain của bạn)
sudo certbot certonly --standalone -d norda.vn -d www.norda.vn

# Cert sẽ ở: /etc/letsencrypt/live/norda.vn/
# nginx.conf đã được cấu hình sẵn cho SSL

# Restart nginx
docker-compose restart nginx
```

### Deploy frontend lên Netlify/Vercel

```bash
# Option 1: Netlify Drop
# Kéo thả thư mục norda-project/ vào netlify.com/drop

# Option 2: Vercel CLI
npm i -g vercel
cd norda-project
vercel deploy

# Option 3: GitHub Pages
# Push lên GitHub repo
# Settings → Pages → Deploy from main branch

# Sau deploy, update FRONTEND_URL trong .env backend:
FRONTEND_URL=https://your-app.netlify.app
```

### Environment khuyến nghị production

```env
NODE_ENV=production
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/norda
JWT_SECRET=<random 64 chars>
JWT_REFRESH_SECRET=<random 64 chars>
FRONTEND_URL=https://norda.vn
ADMIN_URL=https://norda.vn/admin
```

---

## 14. Environment Variables

### .env đầy đủ

```env
# ═══ SERVER ═══════════════════════════════════════
PORT=5000
NODE_ENV=development

# ═══ DATABASE ══════════════════════════════════════
MONGO_URI=mongodb://localhost:27017/norda

# ═══ AUTH ══════════════════════════════════════════
JWT_SECRET=change_this_to_64_random_chars
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=change_this_to_64_random_chars_too
JWT_REFRESH_EXPIRE=30d

# ═══ ANTHROPIC AI ══════════════════════════════════
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-5

# ═══ EMAIL (SMTP) ══════════════════════════════════
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=xxxx-xxxx-xxxx-xxxx
EMAIL_FROM=NORDA Interior <no-reply@norda.vn>
ADMIN_EMAIL=admin@norda.vn

# ═══ CLOUDINARY (upload ảnh) ═══════════════════════
CLOUDINARY_CLOUD_NAME=your_cloud
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# ═══ VNPAY (thanh toán) ════════════════════════════
VNPAY_TMN_CODE=your_merchant_code
VNPAY_HASH_SECRET=your_hash_secret
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:5000/api/payment/vnpay/callback

# ═══ CORS ══════════════════════════════════════════
FRONTEND_URL=http://localhost:3000
ADMIN_URL=http://localhost:3001
BACKEND_URL=http://localhost:5000

# ═══ TÙYCHỌN ═══════════════════════════════════════
# Không điền = tính năng bị skip (không lỗi)
# CLOUDINARY → dùng local /uploads thay thế
# SMTP       → email bị skip, log ra console
# VNPAY      → payment URL trả 503
```

---

## 15. Tùy chỉnh dữ liệu

### Thêm sản phẩm mới (js/data.js)

```javascript
// Thêm vào mảng PRODUCTS
{
  id: 13,                    // ID duy nhất, tăng dần
  name: 'Tên sản phẩm',
  brand: 'NORDA Executive',
  cat: 'ban',               // ban | ghe | sofa | tu
  price: 25_000_000,
  old: null,                // Giá cũ (null = không có)
  badge: 'new',             // new | sale | hot | null
  stars: 5,
  reviews: 0,
  img: 'https://...',       // Ảnh chính
  imgs: ['url1','url2','url3','url4'],   // 4 ảnh gallery
  colors: ['#1A1A18','#6B4F35'],
  sizes: ['120×60cm','140×70cm'],
  mat: 'Gỗ sồi + Khung thép',
  wrt: '3 năm',
  sold: 0,
  stock: 20,
  desc: 'Mô tả sản phẩm...',
}
```

### Đổi thông tin cửa hàng (js/data.js)

```javascript
const STORE_CONFIG = {
  name:    'NORDA',
  phone:   '1800 6868',
  email:   'hello@norda.vn',
  address: '120 Lê Lợi, Hải Phòng',
  free_ship_min: 5_000_000,
  default_theme: 'walnut',  // walnut | midnight | sage
};
```

### Thêm kịch bản chatbot (js/data.js)

```javascript
// Thêm vào mảng CHAT_SCRIPTS
{
  trigger: 'trả góp|installment|góp|0%',
  response: `Chính sách trả góp NORDA:\n💳 **0% lãi suất** 6-12 tháng\n🏦 Hợp tác VCB, TCB, BIDV\n📋 Cần CMND + Thu nhập ≥ 8 triệu/tháng`,
  quickReplies: ['Tính góp hàng tháng', 'Điều kiện vay', 'Tư vấn ngay'],
  products: [2, 5],   // ID sản phẩm gợi ý (optional)
}
```

---

## 16. Chatbot — Đào tạo & Kịch bản

### 12 kịch bản mặc định

| # | Trigger | Mục đích |
|---|---------|----------|
| 1 | `chào\|hello\|hi` | Chào mừng + giới thiệu |
| 2 | `bàn\|desk\|table` | Tư vấn bàn làm việc |
| 3 | `ghế\|chair\|ergonomic` | Tư vấn ghế văn phòng |
| 4 | `sofa\|tiếp khách` | Tư vấn sofa |
| 5 | `tủ\|kệ\|storage` | Tư vấn tủ kệ |
| 6 | `giá\|price\|bao nhiêu` | Bảng giá tham khảo |
| 7 | `giao hàng\|vận chuyển` | Chính sách giao hàng |
| 8 | `bảo hành\|warranty` | Chính sách bảo hành |
| 9 | `khuyến mãi\|sale\|voucher` | Khuyến mãi đang có |
| 10 | `tư vấn\|thiết kế` | Dịch vụ tư vấn miễn phí |
| 11 | `trả góp\|installment` | Chính sách trả góp 0% |
| 12 | `showroom\|địa chỉ` | Thông tin 3 showrooms |

### Chatbot Training trong Admin

1. Mở **Admin Dashboard** → **💬 Đào tạo Chatbot**
2. **Xem/sửa** kịch bản hiện có
3. **Test live** với panel kiểm thử bên phải
4. **Thêm kịch bản** bằng button `+ Thêm kịch bản`
5. Xem **thống kê**: cuộc hội thoại/tháng, tỷ lệ giải quyết, điểm hài lòng

---

## 17. Testing

### Chạy tests

```bash
cd norda-backend

# Tất cả tests
npm test

# Tests kèm coverage report
npm test -- --coverage

# Test 1 file
npx jest tests/auth.test.js

# Watch mode (re-run khi code thay đổi)
npx jest --watch
```

### Test coverage hiện tại

| File | Describe groups | Test cases |
|------|----------------|------------|
| `auth.test.js` | Register, Login, GetMe | 7 tests |
| `products.test.js` | List, Create, GetOne | 6 tests |
| `orders.test.js` | Create, MyOrders | 3 tests |
| **Tổng** | **8 describe** | **16 tests** |

### Thêm test mới

```javascript
// tests/coupons.test.js — ví dụ
describe('POST /api/coupons/validate', () => {
  it('should validate a valid coupon', async () => {
    const res = await request(app)
      .post('/api/coupons/validate')
      .send({ code: 'NORDA25', orderTotal: 20000000 });

    expect(res.status).toBe(200);
    expect(res.body.discount).toBeGreaterThan(0);
  });
});
```

---

## 18. Roadmap

### ✅ v1.0 — Hoàn thành

- [x] Store frontend 8 trang SPA
- [x] Admin dashboard 8 modules
- [x] AI Chatbot (kịch bản + Claude API)
- [x] AI Product Entry (5 chế độ)
- [x] SEO Tab đầy đủ
- [x] 3 Color Schemes
- [x] Backend REST API (60+ endpoints)
- [x] 8 Mongoose models
- [x] JWT auth + refresh token
- [x] Email service (6 templates)
- [x] VNPay HMAC-SHA512
- [x] Docker + Nginx + SSL ready
- [x] 16 unit/integration tests
- [x] Responsive mobile

### 🚧 v1.1 — Sắp ra

- [ ] Cloudinary integration (upload ảnh thật)
- [ ] MoMo payment gateway
- [ ] Bulk product import từ Excel/CSV
- [ ] PWA (Progressive Web App) + offline mode
- [ ] Push notifications
- [ ] Multi-language (EN/VI toggle)

### 🔮 v2.0 — Tương lai

- [ ] AI Image Generation cho sản phẩm (DALL-E / Stable Diffusion)
- [ ] Real-time chat WebSocket (Socket.io)
- [ ] Analytics dashboard thực (GA4 integration)
- [ ] Loyalty program + điểm tích lũy
- [ ] B2B portal riêng với giá sỉ
- [ ] Mobile app (React Native)

---

## 19. Tech Stack

### Frontend

| Công nghệ | Mục đích |
|-----------|----------|
| HTML5 + CSS3 | Structure + Styling |
| Vanilla JavaScript ES2022 | Logic, không framework |
| Playfair Display / Be Vietnam Pro / Inter / Lora | Typography (Google Fonts) |
| Unsplash CDN | Ảnh placeholder |
| Hash-based routing | SPA navigation |
| LocalStorage | Cart, Wishlist, Theme persistence |

### Backend

| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| Node.js | >= 18 | Runtime |
| Express | 4.18 | Web framework |
| Mongoose | 8.2 | MongoDB ODM |
| @anthropic-ai/sdk | 0.39 | Claude AI |
| jsonwebtoken | 9.0 | JWT auth |
| bcryptjs | 2.4 | Password hashing |
| Nodemailer | 6.9 | Email |
| Multer | 1.4 | File upload |
| Winston | 3.13 | Logging |
| Helmet | 7.1 | Security headers |
| express-rate-limit | 7.2 | Rate limiting |
| compression | 1.7 | Gzip |
| Slugify | 1.6 | URL slugs |

### DevOps

| Công nghệ | Mục đích |
|-----------|----------|
| Docker | Containerization |
| docker-compose | Multi-service orchestration |
| Nginx | Reverse proxy, SSL, static files |
| Let's Encrypt / Certbot | Free SSL |
| Jest + Supertest | Testing |
| Nodemon | Hot reload development |

---

## 20. Hỗ trợ & Liên hệ

### Tài liệu tham khảo

| Resource | URL |
|----------|-----|
| Anthropic Docs | https://docs.anthropic.com |
| Claude Models | https://docs.anthropic.com/en/docs/about-claude/models |
| Prompt Engineering | https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview |
| Mongoose Docs | https://mongoosejs.com/docs |
| Express Docs | https://expressjs.com/en/guide |
| VNPay Docs | https://sandbox.vnpayment.vn/apis |

### Tài khoản mặc định sau seed

```
Admin:  admin@norda.vn   /  Admin@123456
Demo:   demo@norda.vn    /  Demo@123456
```

### Mã coupon mặc định

```
NORDA25    — Giảm 25%, đơn từ 10 triệu, tối đa 5 triệu
NEWCUS     — Giảm 500.000₫ cho khách hàng mới
FREESHIP   — Miễn phí vận chuyển
```

### Hotline & Support

```
📞 1800 6868 (Miễn phí · T2-T7: 8:00-18:00)
📧 hello@norda.vn
🌐 https://norda.vn
📍 120 Lê Lợi, Hồng Bàng, Hải Phòng
```

---

## Changelog

### v1.0.0 (2025-03-16)

- 🎉 Initial release
- ✅ Full-stack e-commerce system
- 🤖 Anthropic Claude AI integration (6 endpoints)
- 🎨 3 color themes (Walnut, Midnight, Sage)
- 📧 Email service with 6 templates
- 💳 VNPay HMAC-SHA512 payment
- 🐳 Docker + Nginx deployment
- ✅ 16 automated tests

---

*Built with ❤️ using Anthropic Claude AI*  
*NORDA Interior System v1.0 · MIT License*
