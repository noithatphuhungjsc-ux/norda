-- ═══════════════════════════════════════════════
-- NORDA — Supabase Database Schema
-- Run this in Supabase SQL Editor
-- ═══════════════════════════════════════════════

-- ── PRODUCTS ──────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  brand TEXT DEFAULT '',
  category TEXT DEFAULT 'other',
  price NUMERIC NOT NULL DEFAULT 0,
  old_price NUMERIC DEFAULT NULL,
  stock INTEGER DEFAULT 0,
  sold_count INTEGER DEFAULT 0,
  badge TEXT DEFAULT NULL,
  main_image TEXT DEFAULT '',
  images JSONB DEFAULT '[]',
  description TEXT DEFAULT '',
  material TEXT DEFAULT '',
  sizes JSONB DEFAULT '[]',
  colors JSONB DEFAULT '[]',
  warranty TEXT DEFAULT '',
  tags JSONB DEFAULT '[]',
  rating_avg NUMERIC DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── CATEGORIES ────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon TEXT DEFAULT '',
  description TEXT DEFAULT '',
  product_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── USERS (extends Supabase Auth) ─────────────
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  role TEXT DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'superadmin')),
  address JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── ORDERS ────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  shipping_address TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]',
  subtotal NUMERIC DEFAULT 0,
  shipping_fee NUMERIC DEFAULT 0,
  discount NUMERIC DEFAULT 0,
  total NUMERIC NOT NULL DEFAULT 0,
  coupon_code TEXT DEFAULT NULL,
  payment_method TEXT DEFAULT 'cod',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','confirmed','processing','shipping','delivered','cancelled','returned')),
  note TEXT DEFAULT '',
  tracking_code TEXT DEFAULT NULL,
  carrier TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── REVIEWS ───────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  user_name TEXT DEFAULT '',
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  title TEXT DEFAULT '',
  comment TEXT DEFAULT '',
  images JSONB DEFAULT '[]',
  helpful_count INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── COUPONS ───────────────────────────────────
CREATE TABLE IF NOT EXISTS coupons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  type TEXT DEFAULT 'percent' CHECK (type IN ('percent', 'fixed')),
  value NUMERIC NOT NULL DEFAULT 0,
  min_order NUMERIC DEFAULT 0,
  max_discount NUMERIC DEFAULT NULL,
  usage_limit INTEGER DEFAULT NULL,
  used_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  expires_at TIMESTAMPTZ DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── CART (server-side) ────────────────────────
CREATE TABLE IF NOT EXISTS cart_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  qty INTEGER DEFAULT 1,
  color TEXT DEFAULT NULL,
  size TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id, color, size)
);

-- ═══════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- Products: anyone can read, admin can write
CREATE POLICY "Products are viewable by everyone" ON products FOR SELECT USING (true);
CREATE POLICY "Admin can manage products" ON products FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
);

-- Categories: anyone can read
CREATE POLICY "Categories viewable by everyone" ON categories FOR SELECT USING (true);
CREATE POLICY "Admin can manage categories" ON categories FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
);

-- Profiles: users can read/update their own
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admin can view all profiles" ON profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
);

-- Orders: users see own orders, admin sees all
CREATE POLICY "Users view own orders" ON orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create orders" ON orders FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Admin can manage orders" ON orders FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
);

-- Reviews: anyone can read, authenticated can create
CREATE POLICY "Reviews viewable by everyone" ON reviews FOR SELECT USING (true);
CREATE POLICY "Authenticated can create reviews" ON reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own reviews" ON reviews FOR DELETE USING (auth.uid() = user_id);

-- Coupons: anyone can validate, admin manages
CREATE POLICY "Coupons viewable" ON coupons FOR SELECT USING (true);
CREATE POLICY "Admin can manage coupons" ON coupons FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
);

-- Cart: users manage own cart
CREATE POLICY "Users manage own cart" ON cart_items FOR ALL USING (auth.uid() = user_id);

-- ═══════════════════════════════════════════════
-- SEED DATA — Sản phẩm mẫu nội thất văn phòng
-- ═══════════════════════════════════════════════

-- Categories
INSERT INTO categories (name, slug, icon) VALUES
  ('Bàn làm việc', 'ban', '🗄️'),
  ('Ghế văn phòng', 'ghe', '🪑'),
  ('Sofa', 'sofa', '🛋️'),
  ('Tủ & Kệ', 'tu', '🗃️'),
  ('Phụ kiện', 'phukien', '🔧');

-- Products
INSERT INTO products (name, slug, brand, category, price, old_price, stock, sold_count, badge, main_image, material, warranty, sizes, colors, tags, rating_avg, rating_count) VALUES
  ('Bàn giám đốc Royal Oak', 'ban-giam-doc-royal-oak', 'NORDA', 'ban', 12500000, 15800000, 15, 234, 'hot', 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&q=80', 'Gỗ sồi tự nhiên', '24 tháng', '["160x80cm","180x90cm"]', '["Nâu sồi","Nâu đậm"]', '["bàn","giám đốc","gỗ sồi"]', 4.8, 156),
  ('Ghế công thái học ErgoMax Pro', 'ghe-cong-thai-hoc-ergomax', 'NORDA', 'ghe', 8900000, 11200000, 28, 567, 'sale', 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=600&q=80', 'Lưới mesh cao cấp + Nhôm', '36 tháng', '["Standard","XL"]', '["Đen","Xám","Trắng"]', '["ghế","ergonomic","công thái học"]', 4.9, 312),
  ('Sofa văn phòng Milano', 'sofa-van-phong-milano', 'NORDA', 'sofa', 18500000, 22000000, 8, 89, 'new', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80', 'Da PU cao cấp + Gỗ thông', '18 tháng', '["2 chỗ","3 chỗ"]', '["Nâu","Đen","Xám"]', '["sofa","phòng khách","da"]', 4.7, 67),
  ('Tủ hồ sơ Smart File', 'tu-ho-so-smart-file', 'NORDA', 'tu', 6800000, 7900000, 42, 178, NULL, 'https://images.unsplash.com/photo-1594620302200-9a762244a156?w=600&q=80', 'Thép không gỉ + MDF', '24 tháng', '["3 ngăn","4 ngăn","5 ngăn"]', '["Trắng","Xám","Đen"]', '["tủ","hồ sơ","thép"]', 4.5, 89),
  ('Bàn họp hội nghị Prestige', 'ban-hop-prestige', 'NORDA', 'ban', 28500000, 35000000, 5, 34, 'hot', 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80', 'Gỗ óc chó + Kính cường lực', '36 tháng', '["240x120cm","300x150cm"]', '["Nâu óc chó"]', '["bàn họp","hội nghị","cao cấp"]', 4.9, 28),
  ('Ghế chân quỳ Harmony', 'ghe-chan-quy-harmony', 'NORDA', 'ghe', 3200000, 4100000, 65, 423, 'sale', 'https://images.unsplash.com/photo-1503602642458-232111445657?w=600&q=80', 'Nệm bọc vải + Sắt sơn tĩnh điện', '12 tháng', '["Standard"]', '["Đen","Nâu","Xanh navy"]', '["ghế","chân quỳ","phòng họp"]', 4.3, 201),
  ('Kệ sách văn phòng Nordic', 'ke-sach-nordic', 'NORDA', 'tu', 4500000, NULL, 30, 156, 'new', 'https://images.unsplash.com/photo-1594620302200-9a762244a156?w=600&q=80', 'Gỗ thông + Sắt sơn', '18 tháng', '["4 tầng","5 tầng"]', '["Trắng-Gỗ","Đen-Gỗ"]', '["kệ","sách","nordic"]', 4.6, 98),
  ('Bàn làm việc chỉnh độ cao SmartDesk', 'ban-smart-desk', 'NORDA', 'ban', 15800000, 19500000, 20, 189, 'hot', 'https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?w=600&q=80', 'MDF phủ Melamine + Động cơ điện', '36 tháng', '["120x60cm","140x70cm","160x80cm"]', '["Trắng","Gỗ sồi","Đen"]', '["bàn","standing desk","chỉnh cao"]', 4.8, 145),
  ('Đèn bàn LED WorkLight', 'den-ban-led-worklight', 'NORDA', 'phukien', 1200000, 1500000, 100, 890, 'sale', 'https://images.unsplash.com/photo-1507473885765-e6ed057ab6fe?w=600&q=80', 'Nhôm + ABS', '12 tháng', '["Standard"]', '["Trắng","Đen","Bạc"]', '["đèn","LED","phụ kiện"]', 4.4, 234),
  ('Ghế bar Counter Stool', 'ghe-bar-counter-stool', 'NORDA', 'ghe', 2800000, NULL, 45, 67, NULL, 'https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?w=600&q=80', 'Gỗ sồi + Nệm da PU', '12 tháng', '["65cm","75cm"]', '["Nâu","Đen","Trắng"]', '["ghế bar","quầy","cao"]', 4.2, 45);

-- Coupons
INSERT INTO coupons (code, type, value, min_order, max_discount, usage_limit, is_active, expires_at) VALUES
  ('NORDA25', 'percent', 25, 5000000, 3000000, 100, TRUE, '2026-12-31'),
  ('WELCOME10', 'percent', 10, 2000000, 1500000, 500, TRUE, '2026-12-31'),
  ('FREESHIP', 'fixed', 500000, 3000000, NULL, 200, TRUE, '2026-06-30');

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, phone)
  VALUES (new.id, COALESCE(new.raw_user_meta_data->>'name', ''), COALESCE(new.raw_user_meta_data->>'phone', ''));
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Generate order code
CREATE OR REPLACE FUNCTION generate_order_code()
RETURNS trigger AS $$
BEGIN
  IF NEW.order_code IS NULL OR NEW.order_code = '' THEN
    NEW.order_code := '#NORDA-' || LPAD(FLOOR(RANDOM() * 90000 + 10000)::TEXT, 5, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER set_order_code
  BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION generate_order_code();

-- Updated_at auto-update
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
