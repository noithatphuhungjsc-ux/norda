-- Fix RLS infinite recursion in profiles table

-- Drop all admin policies that reference profiles table
DROP POLICY IF EXISTS "Admin can manage products" ON products;
DROP POLICY IF EXISTS "Admin can manage categories" ON categories;
DROP POLICY IF EXISTS "Admin can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admin can manage orders" ON orders;
DROP POLICY IF EXISTS "Admin can manage coupons" ON coupons;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

-- Products: simple - everyone can read (already exists), admin uses service_role key
CREATE POLICY "Admin manage products" ON products FOR ALL USING (
  (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','superadmin')
);

-- Categories: same pattern
CREATE POLICY "Admin manage categories" ON categories FOR ALL USING (
  (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','superadmin')
);

-- Orders: admin
CREATE POLICY "Admin manage orders" ON orders FOR ALL USING (
  (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','superadmin')
);

-- Coupons: admin
CREATE POLICY "Admin manage coupons" ON coupons FOR ALL USING (
  (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','superadmin')
);

-- Profiles: no recursion - just check auth.uid()
CREATE POLICY "View own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
