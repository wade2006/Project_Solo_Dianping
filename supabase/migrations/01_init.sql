-- categories
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    icon VARCHAR(50),
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- merchants
CREATE TABLE merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category_id UUID REFERENCES categories(id),
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    business_hours VARCHAR(100),
    rating DECIMAL(2,1) DEFAULT 0.0 CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0,
    price_range VARCHAR(10),
    cover_image TEXT,
    images JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT true,
    owner_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- reviews
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    content TEXT NOT NULL,
    images JSONB DEFAULT '[]',
    is_approved BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, merchant_id)
);

-- favorites
CREATE TABLE favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, merchant_id)
);

-- Initial Data
INSERT INTO categories (name, icon, sort_order) VALUES
('餐饮美食', 'Utensils', 1),
('购物商城', 'ShoppingBag', 2),
('娱乐休闲', 'Ticket', 3),
('生活服务', 'Wrench', 4),
('酒店住宿', 'Bed', 5);

-- Initial Merchants Data for demo
INSERT INTO merchants (name, description, address, phone, business_hours, rating, review_count, price_range, cover_image) VALUES
('星巴克咖啡', '知名连锁咖啡店，提供各种咖啡饮品和糕点', '市中心商业街1号', '010-12345678', '08:00-22:00', 4.5, 128, '￥￥', 'https://images.unsplash.com/photo-1559925393-8be0ec4767c8'),
('全聚德烤鸭', '百年老字号，正宗北京烤鸭', '美食大道88号', '010-87654321', '11:00-21:30', 4.8, 356, '￥￥￥', 'https://images.unsplash.com/photo-1544025162-d76694265947'),
('万达影城', '现代化多厅影院，提供优质观影体验', '万达广场4楼', '010-55556666', '10:00-24:00', 4.6, 210, '￥￥', 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba'),
('希尔顿酒店', '五星级豪华酒店，舒适入住体验', '滨海大道100号', '010-99998888', '24小时营业', 4.7, 520, '￥￥￥￥', 'https://images.unsplash.com/photo-1566073771259-6a8506099945');

-- RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT ON categories TO anon, authenticated;
GRANT SELECT ON merchants TO anon, authenticated;
GRANT SELECT ON reviews TO anon, authenticated;

GRANT ALL PRIVILEGES ON reviews TO authenticated;
GRANT ALL PRIVILEGES ON favorites TO authenticated;
GRANT ALL PRIVILEGES ON merchants TO authenticated;

-- Policies
CREATE POLICY "Public categories are viewable by everyone" ON categories FOR SELECT USING (true);
CREATE POLICY "Public merchants are viewable by everyone" ON merchants FOR SELECT USING (is_active = true);
CREATE POLICY "Merchants can be inserted by authenticated" ON merchants FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Merchants can be updated by authenticated" ON merchants FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Merchants can be deleted by authenticated" ON merchants FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Public reviews are viewable by everyone" ON reviews FOR SELECT USING (is_approved = true OR user_id = auth.uid());
CREATE POLICY "Users can insert their own reviews" ON reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own reviews" ON reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reviews" ON reviews FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own favorites" ON favorites FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own favorites" ON favorites FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own favorites" ON favorites FOR DELETE USING (auth.uid() = user_id);
