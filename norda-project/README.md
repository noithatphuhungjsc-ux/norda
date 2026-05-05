# 🪑 NORDA Interior — Hệ thống bán hàng nội thất văn phòng

> **Full-stack e-commerce + Admin Dashboard + AI Chatbot + AI Product Entry + SEO Tool**  
> Được xây dựng bằng Vanilla HTML/CSS/JS + Anthropic Claude API

---

## 📋 Mục lục

- [Tổng quan dự án](#-tổng-quan-dự-án)
- [Cấu trúc thư mục](#-cấu-trúc-thư-mục)
- [Cài đặt nhanh](#-cài-đặt-nhanh)
- [3 Color Schemes](#-3-color-schemes)
- [Các trang & tính năng](#-các-trang--tính-năng)
- [Tích hợp Anthropic API](#-tích-hợp-anthropic-api)
- [Hướng dẫn tùy chỉnh](#-hướng-dẫn-tùy-chỉnh)
- [Prompt Engineering cho Chatbot](#-prompt-engineering-cho-chatbot)
- [Cấu trúc dữ liệu sản phẩm](#-cấu-trúc-dữ-liệu-sản-phẩm)
- [Roadmap](#-roadmap)

---

## 🎯 Tổng quan dự án

```
NORDA INTERIOR SYSTEM
│
├── 🛍️  STORE (Khách hàng)
│   ├── Trang chủ — Hero, Flash Sale countdown, Categories, Best Sellers
│   ├── Sản phẩm — Filter, Sort, Grid/List view, Pagination
│   ├── Chi tiết SP — Gallery, Variants, Add to cart, Reviews, Related
│   ├── Giỏ hàng — Qty, Coupon, Summary
│   ├── Thanh toán — Form, Payment methods
│   └── 💬 AI Chatbot — Kịch bản + Claude API fallback
│
├── ⚙️  ADMIN DASHBOARD (Quản trị)
│   ├── Dashboard — Stats, Charts, Alerts, Recent orders
│   ├── 🤖 AI Analytics — Chat với Claude phân tích kinh doanh
│   ├── Đơn hàng — CRUD, Status management
│   ├── Sản phẩm — Full management table
│   ├── Khách hàng — RFM, VIP tiers
│   ├── Kho hàng — Stock alerts, Import
│   ├── 💬 Đào tạo Chatbot — Script management, Live test
│   └── Cài đặt — AI model, tone, config
│
└── 📦  AI PRODUCT ENTRY (Nhập sản phẩm AI)
    ├── 5 chế độ nhập — Text/URL/Image/Clone/Manual
    ├── AI Form Fill — Claude tự điền 100% fields
    ├── Nhập hàng loạt — Bulk AI processing
    ├── 🔍 SEO Tab đầy đủ — KW research, Meta, Preview, Schema
    └── Import từ file — Excel/CSV với AI mapping
```

---

## 📁 Cấu trúc thư mục

```
norda-project/
│
├── 📄 index.html              # Store frontend (tất cả trang)
├── 📄 admin.html              # Admin dashboard
├── 📄 product-entry.html      # AI nhập sản phẩm + SEO
│
├── 📁 css/
│   ├── theme-walnut.css       # 🟤 Scheme 1: Walnut — Sang trọng ấm áp
│   ├── theme-midnight.css     # 🔵 Scheme 2: Midnight — Tối hiện đại
│   ├── theme-sage.css         # 🌿 Scheme 3: Sage — Tự nhiên mát mẻ
│   └── base.css               # Base styles (shared)
│
├── 📁 js/
│   ├── data.js                # Product data, Orders, Customers
│   ├── store.js               # Store logic (cart, nav, render)
│   ├── admin.js               # Admin dashboard logic
│   ├── chatbot.js             # Chatbot scripts + API calls
│   ├── product-entry.js       # AI product entry logic
│   └── seo.js                 # SEO analyzer + tools
│
├── 📁 assets/
│   └── logo.svg               # NORDA logo vector
│
├── 📄 README.md               # (file này)
└── 📄 .env.example            # API keys template
```

---

## 🚀 Cài đặt nhanh

### Option 1 — Single file (không cần server)
```bash
# Chỉ cần mở file trong trình duyệt
open index.html
# hoặc
open norda-full-system.html
```

### Option 2 — Local server (khuyến nghị)
```bash
# Python
python -m http.server 3000

# Node.js
npx serve .

# VS Code: Cài Live Server extension, click "Go Live"
```

### Option 3 — Deploy lên Netlify/Vercel (miễn phí)
```bash
# Netlify drop
# Kéo thả thư mục vào netlify.com/drop

# Vercel CLI
npm i -g vercel
vercel deploy
```

---

## 🎨 3 Color Schemes

### Cách áp dụng theme

**Trong HTML** — thêm vào thẻ `<link>`:
```html
<!-- Chọn 1 trong 3 theme -->
<link rel="stylesheet" href="css/theme-walnut.css">
<link rel="stylesheet" href="css/theme-midnight.css">
<link rel="stylesheet" href="css/theme-sage.css">
```

**Hoặc dùng JavaScript** để switch real-time:
```js
function applyTheme(name) {
  document.getElementById('theme-css').href = `css/theme-${name}.css`;
  localStorage.setItem('norda-theme', name);
}
// Gọi: applyTheme('walnut') | applyTheme('midnight') | applyTheme('sage')
```

---

### 🟤 Theme 1: Walnut — Sang trọng & Ấm áp

> **Mood:** Premium, Trustworthy, Warm luxury  
> **Dùng cho:** Thương hiệu cao cấp, khách hàng doanh nghiệp B2B

```css
/* css/theme-walnut.css */
:root {
  /* === CORE BRAND === */
  --primary:        #C17D3C;   /* Walnut amber — CTA, links, accents */
  --primary-d:      #A5622A;   /* Darker walnut — hover states */
  --primary-l:      #F5EBE0;   /* Light amber — backgrounds, badges */
  --primary-xl:     #FDF6EE;   /* Very light — section bg */

  /* === BACKGROUNDS === */
  --bg:             #F8F7F4;   /* Warm off-white — page bg */
  --white:          #FFFFFF;   /* Cards, modals */
  --cream:          #F5F0E8;   /* Subtle sections */

  /* === TEXT === */
  --charcoal:       #1A1A18;   /* Headings, strong text */
  --text:           #1A1A18;   /* Body text */
  --text-2:         #4A4844;   /* Secondary text */
  --text-3:         #8A8782;   /* Muted, hints */

  /* === STATUS === */
  --red:            #D0392B;   /* Danger, sale badges */
  --red-l:          #FDECEA;
  --green:          #2D7A4F;   /* Success, stock */
  --green-l:        #E8F5EE;
  --blue:           #2563EB;   /* Info, links */
  --blue-l:         #EFF6FF;
  --gold:           #F59E0B;   /* Stars, ratings */
  --purple:         #7C3AED;   /* AI features */
  --purple-l:       rgba(124,58,237,.12);

  /* === BORDERS & SHADOWS === */
  --border:         #E8E6E1;
  --border-2:       #D4CFC6;
  --shadow-sm:      0 1px 4px rgba(0,0,0,.06);
  --shadow:         0 2px 8px rgba(0,0,0,.08);
  --shadow-md:      0 4px 16px rgba(0,0,0,.12);
  --shadow-lg:      0 8px 32px rgba(0,0,0,.16);

  /* === LAYOUT === */
  --radius:         6px;
  --radius-sm:      4px;
  --radius-lg:      12px;
  --radius-xl:      20px;

  /* === TYPOGRAPHY === */
  --font-display:   'Playfair Display', Georgia, serif;
  --font-body:      'Be Vietnam Pro', -apple-system, sans-serif;

  /* === ADMIN DARK === */
  --adm-bg:         #0F172A;
  --adm-sidebar:    #1E293B;
  --adm-card:       #1E293B;
  --adm-border:     #334155;
  --adm-text:       #F1F5F9;
  --adm-text-2:     #94A3B8;
}

/* Walnut-specific overrides */
.logo span           { color: var(--primary); }
.btn-primary         { background: var(--primary); }
.nav-active          { border-color: var(--primary); color: var(--primary); }
.flash-sale          { background: linear-gradient(90deg, #D0392B, #E8522A); }
.hero-tag            { background: var(--primary); }
.price-badge         { color: var(--red); }
```

---

### 🔵 Theme 2: Midnight — Tối & Hiện đại

> **Mood:** Tech-forward, Bold, Premium Dark  
> **Dùng cho:** Startup, công ty công nghệ, thế hệ trẻ

```css
/* css/theme-midnight.css */
:root {
  /* === CORE BRAND === */
  --primary:        #3B82F6;   /* Electric blue — modern, tech */
  --primary-d:      #1D4ED8;   /* Deep blue — hover */
  --primary-l:      #EFF6FF;   /* Light blue tint */
  --primary-xl:     #F8FBFF;

  /* === BACKGROUNDS === */
  --bg:             #F0F4F8;   /* Cool light gray */
  --white:          #FFFFFF;
  --cream:          #E8EDF4;   /* Blue-tinted cream */

  /* === TEXT === */
  --charcoal:       #0F1729;   /* Deep midnight */
  --text:           #1E293B;
  --text-2:         #475569;
  --text-3:         #94A3B8;

  /* === STATUS === */
  --red:            #EF4444;
  --red-l:          #FEF2F2;
  --green:          #10B981;
  --green-l:        #ECFDF5;
  --blue:           #3B82F6;
  --blue-l:         #EFF6FF;
  --gold:           #F59E0B;
  --purple:         #8B5CF6;
  --purple-l:       rgba(139,92,246,.12);

  /* === BORDERS & SHADOWS === */
  --border:         #CBD5E1;
  --border-2:       #94A3B8;
  --shadow-sm:      0 1px 4px rgba(15,23,41,.08);
  --shadow:         0 2px 12px rgba(15,23,41,.1);
  --shadow-md:      0 4px 20px rgba(15,23,41,.15);
  --shadow-lg:      0 8px 40px rgba(15,23,41,.2);

  /* === LAYOUT === */
  --radius:         8px;
  --radius-sm:      5px;
  --radius-lg:      14px;
  --radius-xl:      24px;

  /* === TYPOGRAPHY === */
  --font-display:   'Inter', -apple-system, sans-serif;
  --font-body:      'Inter', -apple-system, sans-serif;

  /* === ADMIN DARK === */
  --adm-bg:         #020817;
  --adm-sidebar:    #0F1729;
  --adm-card:       #0F1729;
  --adm-border:     #1E293B;
  --adm-text:       #E2E8F0;
  --adm-text-2:     #64748B;
}

/* Midnight-specific overrides */
.logo span           { color: var(--primary); }
.btn-primary         { background: var(--primary); border-radius: var(--radius-lg); }
.nav-active          { border-color: var(--primary); color: var(--primary); }
.flash-sale          { background: linear-gradient(90deg, #1D4ED8, #3B82F6); }
.hero-main           { background: linear-gradient(135deg, #0F1729, #1E3A5F); }
.hero-tag            { background: var(--primary); border-radius: var(--radius-xl); }
.price-badge         { color: var(--primary); }
.cat-bar             { background: #0F1729; }
.cat-bar-item        { color: #94A3B8; }
.cat-bar-item.active { color: var(--primary); }
```

---

### 🌿 Theme 3: Sage — Tự nhiên & Bền vững

> **Mood:** Eco-conscious, Calm, Organic  
> **Dùng cho:** Thương hiệu xanh, gỗ tự nhiên, wellness at work

```css
/* css/theme-sage.css */
:root {
  /* === CORE BRAND === */
  --primary:        #4D7C5F;   /* Forest sage — natural, calm */
  --primary-d:      #3A5E47;   /* Deep sage — hover */
  --primary-l:      #EBF4EE;   /* Sage tint — backgrounds */
  --primary-xl:     #F4FAF6;

  /* === BACKGROUNDS === */
  --bg:             #F6F7F4;   /* Nature off-white */
  --white:          #FDFFFE;   /* Pure with warm tint */
  --cream:          #EDF0E8;   /* Earthy cream */

  /* === TEXT === */
  --charcoal:       #1C2219;   /* Forest dark */
  --text:           #1C2219;
  --text-2:         #445040;
  --text-3:         #7A8C78;

  /* === STATUS === */
  --red:            #C84B31;   /* Terracotta — warmer red */
  --red-l:          #FDF0EC;
  --green:          #2E7D4F;   /* Deep forest green */
  --green-l:        #E8F5EE;
  --blue:           #4A7FA5;   /* Muted blue */
  --blue-l:         #EAF3FA;
  --gold:           #D4922E;   /* Amber — earthy gold */
  --purple:         #7B5EA7;   /* Lavender */
  --purple-l:       rgba(123,94,167,.12);

  /* === BORDERS & SHADOWS === */
  --border:         #D8DDD4;   /* Soft green-gray border */
  --border-2:       #B8C4B2;
  --shadow-sm:      0 1px 4px rgba(28,34,25,.06);
  --shadow:         0 2px 8px rgba(28,34,25,.08);
  --shadow-md:      0 4px 16px rgba(28,34,25,.12);
  --shadow-lg:      0 8px 32px rgba(28,34,25,.16);

  /* === LAYOUT === */
  --radius:         6px;
  --radius-sm:      3px;
  --radius-lg:      10px;
  --radius-xl:      18px;

  /* === TYPOGRAPHY === */
  --font-display:   'Lora', Georgia, serif;
  --font-body:      'Source Sans 3', system-ui, sans-serif;

  /* === ADMIN DARK === */
  --adm-bg:         #0E1A11;
  --adm-sidebar:    #172519;
  --adm-card:       #172519;
  --adm-border:     #253B29;
  --adm-text:       #E8F0E9;
  --adm-text-2:     #7A9C7D;
}

/* Sage-specific overrides */
.logo span           { color: var(--primary); }
.btn-primary         { background: var(--primary); }
.nav-active          { border-color: var(--primary); color: var(--primary); }
.flash-sale          { background: linear-gradient(90deg, #C84B31, #D4692E); }
.hero-main           { background: linear-gradient(135deg, #1C2A1E, #2E5040); }
.hero-tag            { background: var(--primary); }
.price-badge         { color: var(--red); }
.trust-bar           { background: #EDF0E8; }
.topbar              { background: #1C2A1E; }
.cat-bar             { border-bottom-color: var(--border); }
.cat-bar-item.active { color: var(--primary); border-color: var(--primary); }
```

---

## 📑 Các trang & tính năng

### 🛍️ Store — `index.html`

| Trang | Route | Tính năng chính |
|-------|-------|-----------------|
| Trang chủ | `#home` | Hero banner, Flash sale countdown, 5 danh mục, Best sellers tabs, Promo strip, New arrivals, On sale |
| Sản phẩm | `#products` | Sidebar filter (cat/price/rating/brand), Grid/List view, Sort, Pagination, Active tags |
| Chi tiết | `#detail/:id` | Gallery 4 ảnh, Variant selector (màu/size), Qty, Add to cart, Buy now, 4 policies, Tabs (mô tả/specs/reviews), Related products |
| Giỏ hàng | `#cart` | Qty update, Remove, Coupon input, Summary box, Checkout CTA |
| Thanh toán | `#checkout` | Form 3 bước, 4 payment methods, Order preview |
| Đặt hàng xong | `#success` | Order ID, CTA tiếp tục |
| Về chúng tôi | `#about` | Stats, Story, Commitment |
| Liên hệ | `#contact` | Form tư vấn, Thông tin, 3 showrooms |

### ⚙️ Admin — `admin.html`

| Module | Mô tả |
|--------|-------|
| Dashboard | Revenue chart, Donut chart danh mục, Stock alerts, Top products, Recent orders |
| AI Analytics | Chat trực tiếp với Claude Sonnet phân tích dữ liệu kinh doanh |
| Đơn hàng | Filter theo status, Full CRUD table, Status badges |
| Sản phẩm | Bảng 12 sản phẩm, Product image preview, Stock status |
| Khách hàng | VIP/Gold/Silver/New tiers, Total spend, RFM indicators |
| Kho hàng | Stock level, Warning threshold, Import button |
| Đào tạo Chatbot | Script editor (trigger → response), Live test panel, Thống kê chatbot |
| Cài đặt | Store info, AI model selector, Tone config, Temperature slider |

### 📦 AI Product Entry — `product-entry.html`

| Tab | Chức năng |
|-----|-----------|
| ✨ Nhập một SP | 5 chế độ: Mô tả tự nhiên / URL / Hình ảnh / Nhân bản / Thủ công |
| 📦 Hàng loạt | Bulk text input → AI process → Preview table → Import all |
| 📋 Import file | Excel/CSV upload với AI column mapping |
| 🔍 AI SEO | Keyword research, Meta editor, 4-platform preview, Checklist, Schema, Competitors |

---

## 🤖 Tích hợp Anthropic API

### Setup API Key

**Không cần backend** — API calls thực hiện trực tiếp từ browser trong môi trường Claude.ai.  
Khi deploy thực tế, cần proxy server để bảo vệ API key.

```javascript
// Cách gọi API (đã tích hợp trong code)
const response = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    // Trong production: thêm 'x-api-key': process.env.ANTHROPIC_API_KEY
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-5',   // Model tối ưu cho tốc độ + chất lượng
    max_tokens: 1000,
    system: SYSTEM_PROMPT,
    messages: conversationHistory
  })
});
```

### Models được sử dụng

| Tính năng | Model | Lý do |
|-----------|-------|-------|
| Chatbot bán hàng | `claude-sonnet-4-5` | Cân bằng tốc độ/chất lượng |
| AI Analytics (Admin) | `claude-sonnet-4-5` | Phân tích phức tạp |
| AI Product Entry | `claude-sonnet-4-5` | Điền form JSON chính xác |
| AI SEO Analyzer | `claude-sonnet-4-5` | Phân tích keyword |
| AI Meta Writer | `claude-sonnet-4-5` | Viết content ngắn |

### Fallback khi không có API

Tất cả AI features đều có **demo fallback** — hệ thống tự điền dữ liệu mẫu thực tế khi API không khả dụng, đảm bảo UX không bị gián đoạn.

---

## 🎛️ Hướng dẫn tùy chỉnh

### Đổi thông tin cửa hàng

```javascript
// js/data.js — Sửa thông tin store
const STORE_CONFIG = {
  name: 'NORDA',
  tagline: 'Nội Thất Văn Phòng Cao Cấp',
  phone: '1800 6868',
  email: 'hello@norda.vn',
  address: '120 Lê Lợi, Hải Phòng',
  hours: 'T2–T7: 8:00–18:00',
  currency: 'VND',
  free_ship_threshold: 5000000,   // Miễn ship từ 5 triệu
  logo_text: 'NORDA.',
  primary_color: '#C17D3C',       // Thay bằng màu thương hiệu
};
```

### Thêm sản phẩm mới

```javascript
// js/data.js — Thêm vào mảng PRODUCTS
{
  id: 13,                          // ID duy nhất, tăng dần
  name: 'Tên sản phẩm đầy đủ',
  brand: 'NORDA Executive',
  cat: 'ban',                      // ban | ghe | sofa | tu
  price: 25000000,                 // Giá bán (VND)
  old: 30000000,                   // Giá cũ (null nếu không có)
  badge: 'new',                    // new | sale | hot | null
  stars: 5,                        // 1-5
  reviews: 42,
  img: 'https://...main-image.jpg',
  imgs: ['url1', 'url2', 'url3', 'url4'],  // 4 ảnh cho gallery
  colors: ['#1A1A18', '#6B4F35'],
  sizes: ['120×60cm', '140×70cm'],
  mat: 'Chất liệu chi tiết',
  wrt: '3 năm',                    // Bảo hành
  sold: 50,                        // Số đã bán (hiển thị)
  stock: 20,                       // Tồn kho thực
  desc: 'Mô tả chi tiết sản phẩm...'
}
```

### Tùy chỉnh chatbot scripts

```javascript
// js/chatbot.js — Thêm kịch bản mới
const CHAT_SCRIPTS = [
  {
    // Từ khóa trigger (phân cách bằng |)
    trigger: 'trả góp|installment|góp|phân kỳ',
    // Nội dung phản hồi (hỗ trợ **bold** và \n)
    response: `Chính sách trả góp NORDA:\n💳 **0% lãi suất** trong 6-12 tháng\n🏦 Hợp tác với VCB, Techcombank, BIDV\n📋 Chỉ cần CMND + thu nhập 8 triệu+/tháng\n\nLiên hệ **1800 6868** để tư vấn chi tiết!`,
    // Quick reply buttons sau tin nhắn
    quickReplies: ['Điều kiện vay', 'Tính góp hàng tháng', 'Tư vấn ngay'],
    // Gợi ý sản phẩm (ID từ PRODUCTS)
    products: [1, 5, 7]
  },
  // ... thêm kịch bản khác
];
```

---

## 🧠 Prompt Engineering cho Chatbot

### System Prompt chuẩn cho bán hàng

```
Bạn là [TÊN_AI] — chuyên gia tư vấn nội thất văn phòng của [THƯƠNG_HIỆU].

DANH MỤC SẢN PHẨM:
[Liệt kê sản phẩm với giá]

CHÍNH SÁCH:
- Giao hàng: Miễn phí đơn từ [X] triệu, 3-5 ngày
- Bảo hành: [X] năm, đổi trả [X] ngày
- Khuyến mãi hiện tại: [Mô tả]

HƯỚNG DẪN TRẢ LỜI:
1. Luôn thân thiện, dùng tiếng Việt tự nhiên
2. Ưu tiên hiểu nhu cầu trước khi gợi ý sản phẩm
3. Luôn đề xuất 1-3 sản phẩm cụ thể phù hợp
4. Khi khách do dự về giá → nhấn mạnh giá trị, bảo hành, trả góp
5. Khi khách quan tâm → tạo urgency (số lượng có hạn, flash sale)
6. Kết thúc bằng CTA: số điện thoại hoặc đặt hàng ngay
7. Không bao giờ nói xấu đối thủ
8. Độ dài lý tưởng: 3-6 câu mỗi tin nhắn
```

### Prompt cho AI Product Entry

```
Bạn là AI chuyên gia nhập sản phẩm cho [THƯƠNG_HIỆU].
Phân tích mô tả sản phẩm và trả về JSON với các trường:
- name: Tên chuẩn SEO (50-70 ký tự)
- category: ban|ghe|sofa|tu
- brand: Tên sub-brand phù hợp
- price_suggested: Giá bán gợi ý (VND)
- short_desc: Mô tả ngắn hấp dẫn (100-120 ký tự)
- description: Mô tả đầy đủ (200-300 ký tự)
- tags: [8-10 từ khóa SEO]
- sizes: [Các kích thước chuẩn]
- material: Chất liệu chi tiết
- warranty: 1|2|3|5 năm
...

QUAN TRỌNG: Chỉ trả về JSON thuần, không markdown, không giải thích.
```

---

## 📊 Cấu trúc dữ liệu sản phẩm

### TypeScript Interface (tham khảo)

```typescript
interface Product {
  id: number;
  name: string;
  brand: string;
  cat: 'ban' | 'ghe' | 'sofa' | 'tu';
  price: number;           // VND
  old?: number | null;     // Giá cũ, null = không có
  badge?: 'new' | 'sale' | 'hot' | null;
  stars: 1 | 2 | 3 | 4 | 5;
  reviews: number;
  img: string;             // URL ảnh chính
  imgs: [string, string, string, string]; // 4 ảnh gallery
  colors: string[];        // HEX codes
  sizes: string[];
  mat: string;             // Chất liệu
  wrt: string;             // Bảo hành
  sold: number;
  stock: number;
  desc: string;
}

interface CartItem extends Product {
  qty: number;
  selectedColor?: string;
  selectedSize?: string;
}

interface Order {
  id: string;              // #NORDA-XXXXX
  customer: string;
  phone: string;
  email: string;
  address: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'done' | 'cancelled';
  date: string;
  paymentMethod: string;
}
```

---

## 🔑 Environment Variables

```bash
# .env.example — Copy thành .env và điền giá trị thực

# Anthropic API (KHÔNG commit file .env thật lên git!)
ANTHROPIC_API_KEY=sk-ant-...

# Store config
STORE_NAME=NORDA Interior
STORE_URL=https://norda.vn
STORE_PHONE=1800 6868
STORE_EMAIL=hello@norda.vn

# Features toggle
ENABLE_AI_CHATBOT=true
ENABLE_AI_PRODUCT_ENTRY=true
ENABLE_ADMIN_PANEL=true
```

---

## 📈 Roadmap

### ✅ Done (v1.0)
- [x] Store frontend hoàn chỉnh (8 trang)
- [x] Admin dashboard với 8 modules
- [x] AI Chatbot với kịch bản + API fallback
- [x] AI Product Entry (5 chế độ)
- [x] AI SEO Tab (keyword, meta, preview, schema)
- [x] 3 color schemes
- [x] Responsive mobile
- [x] Flash sale countdown

### 🚧 v1.1 — Planned
- [ ] Backend API (Node.js + Express)
- [ ] Database (MongoDB / PostgreSQL)
- [ ] Authentication (JWT)
- [ ] Real payment gateway (VNPay, MoMo)
- [ ] Email notifications (order confirm)
- [ ] Image upload thực tế (Cloudinary/S3)
- [ ] PWA + Service Worker

### 🔮 v2.0 — Future
- [ ] AI Image Generation cho sản phẩm
- [ ] Real-time chat (WebSocket)
- [ ] Multi-language (EN/VI)
- [ ] Analytics dashboard thực
- [ ] Loyalty program
- [ ] B2B portal riêng

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES2022) |
| Typography | Playfair Display, Be Vietnam Pro, Lora (Google Fonts) |
| Images | Unsplash CDN (placeholder) |
| AI | Anthropic Claude API (`claude-sonnet-4-5`) |
| Icons | Unicode Emoji (no icon library needed) |
| Charts | Pure CSS bar charts + SVG donut |
| Deployment | Static — Netlify / Vercel / GitHub Pages |

---

## 📄 License

MIT License — Tự do sử dụng cho dự án cá nhân và thương mại.  
Credit appreciated but not required.

---

## 💬 Hỗ trợ

- **Tài liệu Anthropic:** https://docs.anthropic.com
- **Claude Models:** https://docs.anthropic.com/en/docs/about-claude/models
- **Prompt Engineering:** https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview

---

*Built with ❤️ using Claude AI — NORDA Interior System v1.0*
