## 1. 架构设计

```mermaid
graph TD
    A[用户浏览器] --> B[React前端应用]
    B --> C[Supabase SDK]
    C --> D[Supabase认证服务]
    C --> E[Supabase数据库]
    C --> F[Supabase存储服务]
    
    subgraph "前端层"
        B
    end
    
    subgraph "服务层"
        D
        E
        F
    end
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**: vite-init
- **后端**: Supabase (BaaS)
- **数据库**: Supabase PostgreSQL
- **文件存储**: Supabase Storage
- **身份认证**: Supabase Auth

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 首页，展示推荐商户和分类导航 |
| /search | 搜索结果页，显示筛选后的商户列表 |
| /merchant/:id | 商户详情页，展示具体商户信息和评论 |
| /review/:merchantId | 评论页面，用户发表评价和上传图片 |
| /profile | 用户中心，个人信息和评论管理 |
| /login | 登录页面 |
| /register | 注册页面 |
| /admin | 后台管理首页 |
| /admin/reviews | 评论审核管理 |
| /admin/merchants | 商户信息管理 |

## 4. API定义

### 4.1 商户相关API

**获取商户列表**
```
GET /api/merchants
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| category | string | false | 商户分类 |
| location | string | false | 地理位置 |
| rating | number | false | 最低评分 |
| price_range | string | false | 价格区间 |
| page | number | true | 页码 |
| limit | number | true | 每页数量 |

响应：
```json
{
  "data": [
    {
      "id": "merchant_id",
      "name": "商户名称",
      "category": "餐饮",
      "rating": 4.5,
      "review_count": 128,
      "price_range": "￥￥",
      "address": "详细地址",
      "cover_image": "图片URL"
    }
  ],
  "total": 100,
  "page": 1
}
```

**获取商户详情**
```
GET /api/merchants/:id
```

响应：
```json
{
  "id": "merchant_id",
  "name": "商户名称",
  "description": "商户描述",
  "phone": "联系电话",
  "address": "详细地址",
  "business_hours": "营业时间",
  "rating": 4.5,
  "review_count": 128,
  "images": ["图片URL数组"],
  "reviews": [
    {
      "id": "review_id",
      "user_name": "用户名",
      "rating": 5,
      "content": "评论内容",
      "images": ["评论图片"],
      "created_at": "2024-01-01"
    }
  ]
}
```

### 4.2 评论相关API

**发表评论**
```
POST /api/reviews
```

请求：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| merchant_id | string | true | 商户ID |
| rating | number | true | 评分(1-5) |
| content | string | true | 评论内容 |
| images | array | false | 图片URL数组 |

**获取评论列表**
```
GET /api/reviews/:merchantId
```

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ FAVORITES : saves
    MERCHANTS ||--o{ REVIEWS : receives
    MERCHANTS ||--o{ IMAGES : has
    MERCHANTS }o--|| CATEGORIES : belongs_to

    USERS {
        uuid id PK
        string email UK
        string phone UK
        string password_hash
        string nickname
        string avatar_url
        string role
        timestamp created_at
        timestamp updated_at
    }
    
    MERCHANTS {
        uuid id PK
        string name
        text description
        uuid category_id FK
        string address
        string phone
        string business_hours
        float rating
        int review_count
        string price_range
        boolean is_active
        timestamp created_at
    }
    
    CATEGORIES {
        uuid id PK
        string name
        string icon
        int sort_order
    }
    
    REVIEWS {
        uuid id PK
        uuid user_id FK
        uuid merchant_id FK
        int rating
        text content
        jsonb images
        boolean is_approved
        timestamp created_at
    }
    
    IMAGES {
        uuid id PK
        uuid merchant_id FK
        string url
        boolean is_cover
        int sort_order
    }
    
    FAVORITES {
        uuid id PK
        uuid user_id FK
        uuid merchant_id FK
        timestamp created_at
    }
```

### 5.2 数据定义语言

**用户表 (users)**
```sql
-- 创建用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(50) NOT NULL,
    avatar_url TEXT,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'merchant', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
```

**商户表 (merchants)**
```sql
-- 创建商户表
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
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_merchants_category ON merchants(category_id);
CREATE INDEX idx_merchants_rating ON merchants(rating DESC);
CREATE INDEX idx_merchants_active ON merchants(is_active);
```

**评论表 (reviews)**
```sql
-- 创建评论表
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    content TEXT NOT NULL,
    images JSONB DEFAULT '[]',
    is_approved BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, merchant_id)
);

-- 创建索引
CREATE INDEX idx_reviews_merchant ON reviews(merchant_id);
CREATE INDEX idx_reviews_user ON reviews(user_id);
CREATE INDEX idx_reviews_approved ON reviews(is_approved);
CREATE INDEX idx_reviews_created ON reviews(created_at DESC);
```

**分类表 (categories)**
```sql
-- 创建分类表
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    icon VARCHAR(50),
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 插入初始数据
INSERT INTO categories (name, icon, sort_order) VALUES
('餐饮美食', 'restaurant', 1),
('购物商城', 'shopping', 2),
('娱乐休闲', 'entertainment', 3),
('生活服务', 'service', 4),
('酒店住宿', 'hotel', 5);
```

### 5.3 Supabase访问权限设置

```sql
-- 基本读取权限
GRANT SELECT ON merchants TO anon;
GRANT SELECT ON categories TO anon;
GRANT SELECT ON reviews TO anon;

-- 认证用户完整权限
GRANT ALL PRIVILEGES ON users TO authenticated;
GRANT ALL PRIVILEGES ON reviews TO authenticated;
GRANT ALL PRIVILEGES ON favorites TO authenticated;

-- 评论审核策略
CREATE POLICY "用户只能查看已审核的评论" ON reviews
    FOR SELECT
    USING (is_approved = true OR user_id = auth.uid());

CREATE POLICY "用户只能修改自己的评论" ON reviews
    FOR UPDATE
    USING (user_id = auth.uid());
```