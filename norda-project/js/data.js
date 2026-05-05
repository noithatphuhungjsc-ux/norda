/**
 * NORDA — Product & Store Data
 * js/data.js
 *
 * Chỉnh sửa file này để cập nhật:
 * - STORE_CONFIG: thông tin cửa hàng
 * - PRODUCTS: danh sách sản phẩm
 * - CHAT_SCRIPTS: kịch bản chatbot
 * - ORDERS_DATA: đơn hàng mẫu
 * - CUSTOMERS_DATA: khách hàng mẫu
 */

'use strict';

// ══════════════════════════════════════════════
//  STORE CONFIG — Sửa thông tin cửa hàng ở đây
// ══════════════════════════════════════════════
const STORE_CONFIG = {
  name:             'NORDA',
  tagline:          'Nội Thất Văn Phòng Cao Cấp',
  logo:             'NORDA.',
  phone:            '1800 6868',
  phone_display:    '1800 6868 (Miễn phí)',
  email:            'hello@norda.vn',
  address:          '120 Lê Lợi, Hồng Bàng, Hải Phòng',
  website:          'https://norda.vn',
  currency:         'VND',
  free_ship_min:    5_000_000,    // Miễn ship từ 5 triệu
  hours:            'T2–T7: 8:00–18:00 · CN: 9:00–17:00',
  year_founded:     2009,
  warranty_default: '3 năm',
  return_days:      30,
  ai_model:         'claude-sonnet-4-5',
  default_theme:    'walnut',     // walnut | midnight | sage
};

// ══════════════════════════════════════════════
//  PRODUCT DATA
// ══════════════════════════════════════════════
const PRODUCTS = [
  {
    id: 1,
    name: 'Bàn giám đốc Nordic Oak 160cm',
    brand: 'NORDA Executive',
    cat: 'ban',                           // ban | ghe | sofa | tu
    price: 45_900_000,
    old: null,
    badge: 'new',                         // new | sale | hot | null
    stars: 5,
    reviews: 28,
    img: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900&q=80',
      'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=900&q=80',
      'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=900&q=80',
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=900&q=80',
    ],
    colors: ['#6B4F35', '#1C1C1A', '#F5F0E8'],
    sizes: ['140×70cm', '160×80cm', '180×90cm'],
    mat: 'Gỗ sồi tự nhiên + Khung thép sơn tĩnh điện',
    wrt: '5 năm',
    sold: 142,
    stock: 8,
    desc: 'Bàn giám đốc Nordic Oak thiết kế Scandinavian tinh tế, gỗ sồi nguyên khối xử lý dầu tự nhiên. Khung thép bền bỉ, chân điều chỉnh độ cao.',
  },
  {
    id: 2,
    name: 'Ghế công thái học Ergo Pro X',
    brand: 'NORDA Ergonomics',
    cat: 'ghe',
    price: 18_500_000,
    old: 23_100_000,
    badge: 'sale',
    stars: 5,
    reviews: 156,
    img: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=900&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80',
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=900&q=80',
      'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=900&q=80',
    ],
    colors: ['#1C1C1A', '#4D6358', '#6B4F35'],
    sizes: ['Tiêu chuẩn', 'XL (Tải 120kg)'],
    mat: 'Lưới 3D thoáng khí + Khung nhôm đúc',
    wrt: '3 năm',
    sold: 389,
    stock: 22,
    desc: 'Ghế ergonomic 12 điểm điều chỉnh, lưới 3D thoáng khí tối ưu. Ngồi 8 tiếng liên tục không mỏi lưng.',
  },
  {
    id: 3,
    name: 'Bàn họp Conference Elite 2.4m',
    brand: 'NORDA Meeting',
    cat: 'ban',
    price: 32_800_000,
    old: null,
    badge: null,
    stars: 5,
    reviews: 42,
    img: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=900&q=80',
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&q=80',
      'https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&q=80',
      'https://images.unsplash.com/photo-1594398901394-4e34939a4fd0?w=900&q=80',
    ],
    colors: ['#1C1C1A', '#6B4F35'],
    sizes: ['2.4m (8 người)', '3.0m (10 người)', '3.6m (12 người)'],
    mat: 'Kính cường lực 12mm + Gỗ MDF cao cấp',
    wrt: '5 năm',
    sold: 67,
    stock: 5,
    desc: 'Bàn họp kính cường lực 12mm sang trọng, phù hợp 8-12 người. Khung kim loại cao cấp, có thể tùy chỉnh kích thước.',
  },
  {
    id: 4,
    name: 'Tủ hồ sơ Walnut 4 ngăn',
    brand: 'NORDA Storage',
    cat: 'tu',
    price: 12_400_000,
    old: null,
    badge: 'hot',
    stars: 4,
    reviews: 87,
    img: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80',
      'https://images.unsplash.com/photo-1618221941067-3fbf285945ec?w=900&q=80',
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80',
      'https://images.unsplash.com/photo-1618221941067-3fbf285945ec?w=900&q=80',
    ],
    colors: ['#6B4F35', '#1C1C1A'],
    sizes: ['2 ngăn', '3 ngăn', '4 ngăn'],
    mat: 'Gỗ Walnut veneer cao cấp + Khóa điện tử',
    wrt: '2 năm',
    sold: 213,
    stock: 14,
    desc: 'Tủ hồ sơ vân gỗ Walnut sang trọng, khóa điện tử mã 6 số, tải 30kg/ngăn. Thiết kế linh hoạt phù hợp nhiều phong cách.',
  },
  {
    id: 5,
    name: 'Ghế da thật CEO Leather',
    brand: 'NORDA Luxury',
    cat: 'ghe',
    price: 28_900_000,
    old: null,
    badge: 'new',
    stars: 5,
    reviews: 63,
    img: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=900&q=80',
      'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=900&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80',
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=900&q=80',
    ],
    colors: ['#1C1C1A', '#6B4F35', '#888880'],
    sizes: ['Tiêu chuẩn'],
    mat: 'Da thật Italy kháng nước + Khung thép cao cấp',
    wrt: '5 năm',
    sold: 94,
    stock: 6,
    desc: 'Ghế giám đốc da thật Italy kháng nước, kháng bụi. Tựa lưng cao đến vai, đệm ngồi dày 8cm, ngả 135°.',
  },
  {
    id: 6,
    name: 'Bàn đứng Flex Pro điều chỉnh',
    brand: 'NORDA Active',
    cat: 'ban',
    price: 8_900_000,
    old: 10_500_000,
    badge: 'sale',
    stars: 4,
    reviews: 34,
    img: 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=900&q=80',
      'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900&q=80',
      'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=900&q=80',
      'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=900&q=80',
    ],
    colors: ['#1C1C1A', '#F5F0E8'],
    sizes: ['120×60cm', '140×70cm'],
    mat: 'MDF chống trầy + Chân điều chỉnh điện tử',
    wrt: '3 năm',
    sold: 178,
    stock: 19,
    desc: 'Bàn đứng điều chỉnh 63-128cm, chỉ 3 giây, bộ nhớ 3 vị trí, tải tối đa 80kg. Cải thiện sức khỏe khi làm việc.',
  },
  {
    id: 7,
    name: 'Sofa tiếp khách L-Shape 3m',
    brand: 'NORDA Lounge',
    cat: 'sofa',
    price: 35_600_000,
    old: null,
    badge: null,
    stars: 5,
    reviews: 19,
    img: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
    ],
    colors: ['#888880', '#1C1C1A', '#6B4F35'],
    sizes: ['3 chỗ', '4 chỗ', 'Góc L'],
    mat: 'Vải cao cấp chống thấm + Khung gỗ sồi tự nhiên',
    wrt: '3 năm',
    sold: 45,
    stock: 3,
    desc: 'Sofa L-Shape sang trọng tạo ấn tượng mạnh với khách hàng. Vải cao cấp dễ vệ sinh, khung gỗ sồi tự nhiên bền bỉ.',
  },
  {
    id: 8,
    name: 'Kệ sách Oslo 7 tầng',
    brand: 'NORDA Storage',
    cat: 'tu',
    price: 6_800_000,
    old: null,
    badge: 'new',
    stars: 4,
    reviews: 51,
    img: 'https://images.unsplash.com/photo-1618221941067-3fbf285945ec?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1618221941067-3fbf285945ec?w=900&q=80',
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80',
      'https://images.unsplash.com/photo-1618221941067-3fbf285945ec?w=900&q=80',
      'https://images.unsplash.com/photo-1618221941067-3fbf285945ec?w=900&q=80',
    ],
    colors: ['#6B4F35', '#1C1C1A', '#F5F0E8'],
    sizes: ['5 tầng', '7 tầng'],
    mat: 'Gỗ thông Bắc Âu tự nhiên + Khung thép mạ',
    wrt: '2 năm',
    sold: 132,
    stock: 27,
    desc: 'Kệ sách Scandinavian tối giản, khung thép chắc chắn, gỗ thông tự nhiên. Phù hợp mọi không gian văn phòng hiện đại.',
  },
  {
    id: 9,
    name: 'Bàn nhân viên Module 140cm',
    brand: 'NORDA Workspace',
    cat: 'ban',
    price: 5_200_000,
    old: 6_500_000,
    badge: 'sale',
    stars: 4,
    reviews: 203,
    img: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=900&q=80',
      'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900&q=80',
      'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=900&q=80',
      'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=900&q=80',
    ],
    colors: ['#F5F0E8', '#1C1C1A', '#888880'],
    sizes: ['120×60cm', '140×70cm', '160×80cm'],
    mat: 'MDF cao cấp + Chân thép mạ chrome',
    wrt: '2 năm',
    sold: 567,
    stock: 45,
    desc: 'Bàn nhân viên module linh hoạt ghép nhiều cấu hình open space. Chống trầy, dễ vệ sinh, phù hợp văn phòng lớn.',
  },
  {
    id: 10,
    name: 'Ghế họp Mesh Air',
    brand: 'NORDA Meeting',
    cat: 'ghe',
    price: 3_800_000,
    old: null,
    badge: 'hot',
    stars: 4,
    reviews: 89,
    img: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80',
      'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=900&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80',
    ],
    colors: ['#1C1C1A', '#4D6358'],
    sizes: ['Tiêu chuẩn'],
    mat: 'Lưới 3D thoáng khí + Khung nylon cao cấp',
    wrt: '2 năm',
    sold: 334,
    stock: 52,
    desc: 'Ghế họp lưới nhẹ, thoáng, dễ xếp và di chuyển. Lý tưởng cho phòng họp và khu vực đào tạo.',
  },
  {
    id: 11,
    name: 'Sofa đơn Accent Bouclé',
    brand: 'NORDA Lounge',
    cat: 'sofa',
    price: 8_400_000,
    old: 9_800_000,
    badge: 'sale',
    stars: 4,
    reviews: 27,
    img: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80',
    ],
    colors: ['#C4973F', '#4D6358', '#1C1C1A'],
    sizes: ['Tiêu chuẩn'],
    mat: 'Vải Bouclé cao cấp + Chân gỗ sồi tự nhiên',
    wrt: '2 năm',
    sold: 88,
    stock: 11,
    desc: 'Ghế đơn Accent vải Bouclé hot trend, điểm nhấn hoàn hảo cho góc tiếp khách. Chân gỗ sồi tự nhiên sang trọng.',
  },
  {
    id: 12,
    name: 'Tủ khóa nhân viên 3 cột',
    brand: 'NORDA Storage',
    cat: 'tu',
    price: 4_200_000,
    old: null,
    badge: null,
    stars: 4,
    reviews: 64,
    img: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=600&q=80',
    imgs: [
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80',
      'https://images.unsplash.com/photo-1618221941067-3fbf285945ec?w=900&q=80',
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80',
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80',
    ],
    colors: ['#1C1C1A', '#F5F0E8', '#888880'],
    sizes: ['1 cột', '2 cột', '3 cột'],
    mat: 'Thép sơn tĩnh điện + Khóa mã số điện tử',
    wrt: '2 năm',
    sold: 156,
    stock: 33,
    desc: 'Tủ khóa 3 cột mã số điện tử, module ghép thêm dễ dàng, tải 15kg/ngăn.',
  },
];

// ══════════════════════════════════════════════
//  CHAT SCRIPTS — Kịch bản chatbot bán hàng
// ══════════════════════════════════════════════
const CHAT_SCRIPTS = [
  {
    trigger: 'chào|xin chào|hello|hi|hey|bắt đầu',
    response: `Xin chào! 👋 Tôi là **NORDA Assistant** — trợ lý tư vấn nội thất văn phòng.\n\nTôi có thể giúp bạn:\n• 🔍 Tìm sản phẩm phù hợp\n• 💰 Tư vấn ngân sách\n• 📦 Thông tin giao hàng & bảo hành\n\nBạn đang cần gì hôm nay?`,
    quickReplies: ['Tìm bàn làm việc', 'Tìm ghế văn phòng', 'Xem khuyến mãi', 'Tư vấn trọn bộ'],
    products: null,
  },
  {
    trigger: 'bàn|ban lam viec|desk|table|phòng giám đốc|director',
    response: `Chúng tôi có đầy đủ các loại bàn làm việc:\n\n🗄️ **Bàn giám đốc Nordic Oak** — 45.9 triệu ₫ *(gỗ sồi cao cấp)*\n📋 **Bàn họp Conference Elite** — từ 32.8 triệu ₫\n💼 **Bàn nhân viên Module** — 5.2 triệu ₫ *(đang sale -20%)*\n⬆️ **Bàn đứng Flex Pro** — 8.9 triệu ₫\n\nBạn cần bàn cho không gian nào?`,
    quickReplies: ['Phòng giám đốc', 'Văn phòng mở', 'Phòng họp', 'Xem tất cả bàn'],
    products: [1, 6, 9],
  },
  {
    trigger: 'ghế|ghe|chair|ergonomic|công thái|sức khỏe|lưng',
    response: `NORDA có đầy đủ các loại ghế văn phòng:\n\n🏆 **Ghế Ergo Pro X** — 18.5 triệu ₫ *(giảm 20%, bán chạy nhất!)*\n👑 **Ghế CEO Leather** — 28.9 triệu ₫ *(da thật Italy)*\n👥 **Ghế họp Mesh Air** — 3.8 triệu ₫ *(nhẹ, thoáng)*\n\nGhế ergonomic giúp bảo vệ cột sống khi ngồi 8 tiếng/ngày. Bạn muốn tư vấn loại nào?`,
    quickReplies: ['Ghế giám đốc', 'Ghế nhân viên', 'Mua số lượng lớn'],
    products: [2, 5, 10],
  },
  {
    trigger: 'sofa|sô pha|tiếp khách|reception|lobby|phòng khách',
    response: `Sofa tiếp khách của NORDA:\n\n🛋️ **Sofa L-Shape 3m** — 35.6 triệu ₫ *(sang trọng, tạo ấn tượng với đối tác)*\n🪑 **Sofa đơn Accent Bouclé** — 8.4 triệu ₫ *(đang sale -14%)*\n\nBộ ghế tiếp khách xứng đáng đại diện cho thương hiệu của bạn!`,
    quickReplies: ['Tư vấn layout phòng khách', 'Báo giá trọn gói', 'Xem sofa khác'],
    products: [7, 11],
  },
  {
    trigger: 'tủ|tu|kệ|hồ sơ|lưu trữ|storage|cabinet|locker',
    response: `Hệ thống lưu trữ NORDA:\n\n🗃️ **Tủ hồ sơ Walnut 4 ngăn** — 12.4 triệu ₫ *(hot seller)*\n📚 **Kệ sách Oslo 7 tầng** — 6.8 triệu ₫ *(hàng mới về)*\n🔒 **Tủ khóa nhân viên 3 cột** — 4.2 triệu ₫\n\nTất cả đều có thể tùy chỉnh số ngăn theo nhu cầu!`,
    quickReplies: ['Xem tất cả tủ kệ', 'Tư vấn tối ưu không gian'],
    products: [4, 8, 12],
  },
  {
    trigger: 'giá|gia bao nhiêu|price|cost|bao nhiêu tiền|budget|ngân sách',
    response: `Bảng giá tham khảo NORDA 2025:\n\n📊 **Bàn làm việc:** 5.2 – 45.9 triệu ₫\n📊 **Ghế văn phòng:** 3.8 – 28.9 triệu ₫\n📊 **Sofa tiếp khách:** 8.4 – 35.6 triệu ₫\n📊 **Tủ & Kệ:** 4.2 – 12.4 triệu ₫\n\n💡 **Mua bộ tiết kiệm đến 25%** — dùng mã **NORDA25**\n💳 Trả góp **0% lãi suất** 6-12 tháng`,
    quickReplies: ['Xem combo tiết kiệm', 'Tính toán trả góp', 'Báo giá dự án'],
    products: null,
  },
  {
    trigger: 'giao hàng|vận chuyển|ship|delivery|khi nào nhận|bao lâu',
    response: `Chính sách giao hàng NORDA:\n\n🚚 **Miễn phí** toàn quốc đơn từ **5 triệu ₫**\n📅 Giao trong **3-5 ngày** làm việc\n🔧 **Lắp đặt miễn phí** tận nơi bởi kỹ thuật viên chuyên nghiệp\n📦 Đóng gói chuyên nghiệp, đảm bảo an toàn 100%\n\nHà Nội & HCM: có thể giao trong ngày (đặt trước 10h sáng)`,
    quickReplies: ['Đặt hàng ngay', 'Theo dõi đơn hàng'],
    products: null,
  },
  {
    trigger: 'bảo hành|warranty|hỏng|sửa chữa|bảo trì|đổi trả',
    response: `Chính sách bảo hành NORDA — tốt nhất thị trường:\n\n🛡️ **5 năm** — Bàn, Tủ cao cấp\n🛡️ **3 năm** — Ghế văn phòng, Sofa\n🛡️ **2 năm** — Sản phẩm tiêu chuẩn\n↩️ **Đổi trả 30 ngày** không cần lý do\n🔧 Bảo dưỡng định kỳ miễn phí theo lịch`,
    quickReplies: ['Đăng ký bảo hành', 'Yêu cầu sửa chữa'],
    products: null,
  },
  {
    trigger: 'khuyến mãi|giảm giá|sale|promo|voucher|coupon|mã giảm',
    response: `🔥 **Khuyến mãi đang chạy:**\n\n• **Flash Sale:** Ghế Ergo Pro -20%, Bàn Module -20%, Sofa Bouclé -14%\n• **Mã NORDA25:** Giảm thêm 25% khi mua từ 2 sản phẩm\n• **Trả góp 0%:** 6-12 tháng không lãi suất\n• **Combo văn phòng:** Tiết kiệm tổng 30%\n\n⏰ Flash Sale kết thúc hôm nay lúc 23:59!`,
    quickReplies: ['Áp dụng NORDA25', 'Xem tất cả sale', 'Mua ngay'],
    products: [2, 6, 11],
  },
  {
    trigger: 'tư vấn|thiết kế|design|layout|nội thất văn phòng|office design|trọn gói|whole office',
    response: `NORDA cung cấp dịch vụ tư vấn thiết kế **MIỄN PHÍ** 🎨\n\n✅ Tư vấn layout tối ưu diện tích\n✅ Phối màu sắc & phong cách theo thương hiệu\n✅ Báo giá trọn bộ chi tiết\n✅ 3D visualization miễn phí\n✅ Hỗ trợ lắp đặt & bố trí\n\n👨‍🎨 Đội ngũ 15 nhà thiết kế, kinh nghiệm 10+ năm.\nPhản hồi trong **30 phút** trong giờ hành chính!`,
    quickReplies: ['Đặt lịch tư vấn', 'Xem dự án đã làm', 'Gọi 1800 6868'],
    products: null,
  },
  {
    trigger: 'trả góp|installment|góp|phân kỳ|0%',
    response: `Chương trình trả góp **0% lãi suất** NORDA:\n\n💳 **6 tháng:** Đơn từ 10 triệu ₫\n💳 **12 tháng:** Đơn từ 20 triệu ₫\n🏦 **Ngân hàng hợp tác:** VCB, Techcombank, BIDV, MB Bank\n📋 **Điều kiện:** CMND/CCCD + Thu nhập từ 8 triệu/tháng\n\nVí dụ: Ghế Ergo Pro 18.5 triệu = chỉ **1.542.000₫/tháng** trong 12 tháng!`,
    quickReplies: ['Tính góp ngay', 'Liên hệ vay', 'Xem ghế phù hợp'],
    products: [2, 5],
  },
  {
    trigger: 'showroom|cửa hàng|địa chỉ|xem trực tiếp|offline|tới xem',
    response: `🏢 **Hệ thống showroom NORDA:**\n\n📍 **Hải Phòng (Trụ sở):** 120 Lê Lợi, Hồng Bàng\n   ☎️ 0225 3456 789 · T2-T7: 8:00-18:00\n\n📍 **Hà Nội:** 45 Nguyễn Chí Thanh, Đống Đa\n   ☎️ 024 3456 7890 · T2-T7: 8:30-18:30\n\n📍 **TP.HCM:** 168 Điện Biên Phủ, Bình Thạnh\n   ☎️ 028 3456 7890 · T2-T7: 8:30-18:30\n\nĐặt hẹn trước để được phục vụ riêng và tư vấn ưu tiên!`,
    quickReplies: ['Đặt hẹn tham quan', 'Xem bản đồ'],
    products: null,
  },
];

// ══════════════════════════════════════════════
//  ORDERS DATA — Dữ liệu đơn hàng mẫu
// ══════════════════════════════════════════════
const ORDERS_DATA = [
  { id: '#ND-10348', name: 'Nguyễn Minh Tuấn', phone: '0901 234 567', product: 'Bàn Nordic Oak + Ghế Ergo', total: 64_400_000, date: '16/03/2025', status: 'pending' },
  { id: '#ND-10347', name: 'Trần Thu Hương',   phone: '0912 345 678', product: 'Ghế CEO Leather x2',       total: 57_800_000, date: '16/03/2025', status: 'processing' },
  { id: '#ND-10346', name: 'Lê Văn Khoa',      phone: '0923 456 789', product: 'Sofa L-Shape 3m',          total: 35_600_000, date: '15/03/2025', status: 'shipped' },
  { id: '#ND-10345', name: 'Phạm Thu Hà',      phone: '0934 567 890', product: 'Bàn Module x6 + Mesh x6',  total: 43_200_000, date: '15/03/2025', status: 'done' },
  { id: '#ND-10344', name: 'Hoàng Anh Đức',    phone: '0945 678 901', product: 'Tủ Walnut 4 ngăn',         total: 12_400_000, date: '14/03/2025', status: 'done' },
  { id: '#ND-10343', name: 'Vũ Thị Lan',       phone: '0956 789 012', product: 'Ghế Ergo Pro x3',          total: 55_500_000, date: '14/03/2025', status: 'cancelled' },
  { id: '#ND-10342', name: 'Đỗ Minh Quân',     phone: '0967 890 123', product: 'Bàn họp Conference 3m',    total: 32_800_000, date: '13/03/2025', status: 'done' },
  { id: '#ND-10341', name: 'Ngô Thị Bình',     phone: '0978 901 234', product: 'Kệ sách Oslo x2',          total: 13_600_000, date: '13/03/2025', status: 'done' },
];

// ══════════════════════════════════════════════
//  CUSTOMERS DATA — Dữ liệu khách hàng mẫu
// ══════════════════════════════════════════════
const CUSTOMERS_DATA = [
  { name: 'Nguyễn Minh Tuấn', phone: '0901 234 567', email: 'tuan@techcorp.vn',    orders: 5, total: 248_000_000, last: '16/03/2025', tier: 'VIP' },
  { name: 'Trần Thu Hương',   phone: '0912 345 678', email: 'huong@innovate.vn',   orders: 3, total: 156_000_000, last: '16/03/2025', tier: 'Gold' },
  { name: 'Lê Văn Khoa',      phone: '0923 456 789', email: 'khoa@studio.vn',      orders: 8, total: 89_000_000,  last: '15/03/2025', tier: 'Silver' },
  { name: 'Phạm Thu Hà',      phone: '0934 567 890', email: 'ha@company.vn',       orders: 2, total: 67_000_000,  last: '15/03/2025', tier: 'Regular' },
  { name: 'Hoàng Anh Đức',    phone: '0945 678 901', email: 'duc@biz.vn',          orders: 1, total: 12_400_000,  last: '14/03/2025', tier: 'New' },
];

// ══════════════════════════════════════════════
//  ANALYTICS DATA — Dữ liệu dashboard
// ══════════════════════════════════════════════
const ANALYTICS = {
  revenue_by_month: [180, 210, 195, 240, 280, 265, 310, 295, 330, 285, 360, 420], // triệu ₫
  months: ['T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T1', 'T2', 'T3'],
  category_split: { ban: 38, ghe: 28, sofa: 20, tu: 14 },  // %
  current_month: {
    revenue: 2_400_000_000,
    orders: 347,
    visitors: 18_600,
    cvr: 3.8,                     // %
    revenue_change: +18.2,        // %
    orders_change: +12.5,
    visitors_change: -3.1,
    cvr_change: +0.5,
  },
  chatbot: {
    conversations: 2341,
    resolution_rate: 68,          // %
    satisfaction: 4.7,
    leads: 127,
  },
};

// ══════════════════════════════════════════════
//  SHOWROOMS
// ══════════════════════════════════════════════
const SHOWROOMS = [
  {
    city: 'Hải Phòng',
    isMain: true,
    address: '120 Lê Lợi, Hồng Bàng, Hải Phòng',
    phone: '0225 3456 789',
    hours: 'T2–T7: 8:00–18:00 · CN: 9:00–17:00',
  },
  {
    city: 'Hà Nội',
    isMain: false,
    address: '45 Nguyễn Chí Thanh, Đống Đa, Hà Nội',
    phone: '024 3456 7890',
    hours: 'T2–T7: 8:30–18:30',
  },
  {
    city: 'TP. Hồ Chí Minh',
    isMain: false,
    address: '168 Điện Biên Phủ, Bình Thạnh, TP.HCM',
    phone: '028 3456 7890',
    hours: 'T2–T7: 8:30–18:30',
  },
];

// ══════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════

/** Format số thành tiền VND */
const formatVND = (n) => new Intl.NumberFormat('vi-VN').format(n) + '₫';

/** Tính % giảm giá */
const calcDiscount = (oldPrice, newPrice) =>
  oldPrice ? Math.round((1 - newPrice / oldPrice) * 100) : 0;

/** Render sao rating */
const renderStars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

/** Lọc sản phẩm theo danh mục */
const filterByCategory = (cat) =>
  cat === 'all' ? PRODUCTS : PRODUCTS.filter((p) => p.cat === cat);

/** Tìm sản phẩm theo ID */
const findProduct = (id) => PRODUCTS.find((p) => p.id === +id);

/** Sản phẩm Flash Sale (có giá cũ) */
const getSaleProducts = () => PRODUCTS.filter((p) => p.old !== null);

/** Sản phẩm mới */
const getNewProducts = () => PRODUCTS.filter((p) => p.badge === 'new');

// Export
if (typeof module !== 'undefined') {
  module.exports = {
    STORE_CONFIG, PRODUCTS, CHAT_SCRIPTS, ORDERS_DATA,
    CUSTOMERS_DATA, ANALYTICS, SHOWROOMS,
    formatVND, calcDiscount, renderStars,
    filterByCategory, findProduct, getSaleProducts, getNewProducts,
  };
}
