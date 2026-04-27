import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';
import * as Icons from 'lucide-react';

interface Category {
  id: string;
  name: string;
  icon: string;
}

interface Merchant {
  id: string;
  name: string;
  address: string;
  rating: number;
  review_count: number;
  price_range: string;
  cover_image: string;
  category: { name: string };
}

export default function Home() {
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchData() {
      // Fetch categories
      const { data: catData } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });
      if (catData) setCategories(catData);

      // Fetch recommended merchants
      const { data: merchData } = await supabase
        .from('merchants')
        .select('id, name, address, rating, review_count, price_range, cover_image, category:categories(name)')
        .eq('is_active', true)
        .order('rating', { ascending: false })
        .limit(6);
      
      // Need to cast because category is joined
      if (merchData) {
        setMerchants(merchData as unknown as Merchant[]);
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
    }
  };

  const handleCategoryClick = (categoryId: string) => {
    navigate(`/search?category=${categoryId}`);
  };

  return (
    <div className="space-y-12">
      {/* Search Hero Section */}
      <div className="bg-orange-50 rounded-2xl p-8 md:p-12 text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">发现本地好去处</h1>
        <p className="text-gray-600 mb-8 max-w-2xl mx-auto">探索周边美食、娱乐、生活服务，查看真实用户评价</p>
        
        <form onSubmit={handleSearch} className="max-w-2xl mx-auto relative">
          <div className="relative flex items-center">
            <Search className="absolute left-4 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索商户名、地点或分类..."
              className="w-full pl-12 pr-24 py-4 rounded-full border-0 shadow-sm focus:ring-2 focus:ring-orange-500 text-lg"
            />
            <button
              type="submit"
              className="absolute right-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-full font-medium transition-colors"
            >
              搜索
            </button>
          </div>
        </form>
      </div>

      {/* Categories Grid */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">热门分类</h2>
        {loading ? (
          <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {categories.map((cat) => {
              // Dynamically render icon from lucide-react if it exists, otherwise fallback
              const IconComponent = (Icons as any)[cat.icon] || Icons.HelpCircle;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryClick(cat.id)}
                  className="flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-sm border border-gray-100 hover:border-orange-200 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className="font-medium text-gray-800">{cat.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Recommended Merchants */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">为你推荐</h2>
        {loading ? (
           <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
        ) : merchants.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded-xl border border-gray-100">
            暂无推荐商户
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {merchants.map((merchant) => (
              <div 
                key={merchant.id} 
                onClick={() => navigate(`/merchant/${merchant.id}`)}
                className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer flex flex-col"
              >
                <div className="h-48 overflow-hidden relative">
                  <img 
                    src={merchant.cover_image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b'} 
                    alt={merchant.name} 
                    className="w-full h-full object-cover transition-transform hover:scale-105 duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md text-sm font-bold text-gray-800 flex items-center gap-1">
                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    {merchant.rating.toFixed(1)}
                  </div>
                </div>
                <div className="p-5 flex-grow flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-gray-900 line-clamp-1">{merchant.name}</h3>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                    <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-600">{merchant.category?.name || '未知分类'}</span>
                    <span>{merchant.price_range}</span>
                    <span>·</span>
                    <span>{merchant.review_count} 条评价</span>
                  </div>
                  
                  <div className="mt-auto flex items-start gap-1.5 text-sm text-gray-500 pt-3 border-t border-gray-50">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{merchant.address}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}