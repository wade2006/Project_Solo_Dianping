import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Star, MapPin, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';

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

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const categoryId = searchParams.get('category') || '';
  
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<{id: string, name: string}[]>([]);
  
  // 筛选状态
  const [selectedCategory, setSelectedCategory] = useState(categoryId);
  const [searchInput, setSearchInput] = useState(query);
  const [sortBy, setSortBy] = useState('rating'); // 'rating' or 'review_count'

  const navigate = useNavigate();

  useEffect(() => {
    async function fetchCategories() {
      const { data } = await supabase.from('categories').select('id, name').order('sort_order');
      if (data) setCategories(data);
    }
    fetchCategories();
  }, []);

  useEffect(() => {
    async function fetchMerchants() {
      setLoading(true);
      let supabaseQuery = supabase
        .from('merchants')
        .select('id, name, address, rating, review_count, price_range, cover_image, category:categories(name)')
        .eq('is_active', true);

      if (query) {
        supabaseQuery = supabaseQuery.ilike('name', `%${query}%`);
      }
      if (categoryId) {
        supabaseQuery = supabaseQuery.eq('category_id', categoryId);
      }

      if (sortBy === 'rating') {
        supabaseQuery = supabaseQuery.order('rating', { ascending: false });
      } else {
        supabaseQuery = supabaseQuery.order('review_count', { ascending: false });
      }

      const { data } = await supabaseQuery;
      
      if (data) {
        setMerchants(data as unknown as Merchant[]);
      }
      setLoading(false);
    }
    fetchMerchants();
  }, [query, categoryId, sortBy]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchInput) params.set('q', searchInput);
    if (selectedCategory) params.set('category', selectedCategory);
    setSearchParams(params);
  };

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Sidebar Filters */}
      <div className="w-full md:w-64 shrink-0 space-y-6">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 font-bold text-gray-900 mb-4">
            <Filter className="w-5 h-5" />
            <span>筛选条件</span>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">商户分类</label>
              <select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-orange-500 focus:border-orange-500 text-sm"
              >
                <option value="">全部分类</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">排序方式</label>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input 
                    type="radio" 
                    name="sort" 
                    checked={sortBy === 'rating'} 
                    onChange={() => setSortBy('rating')}
                    className="text-orange-500 focus:ring-orange-500"
                  />
                  评分最高
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input 
                    type="radio" 
                    name="sort" 
                    checked={sortBy === 'review_count'} 
                    onChange={() => setSortBy('review_count')}
                    className="text-orange-500 focus:ring-orange-500"
                  />
                  评价最多
                </label>
              </div>
            </div>
            
            <button 
              onClick={handleSearch}
              className="w-full bg-orange-100 text-orange-600 hover:bg-orange-200 font-medium py-2 rounded-md transition-colors text-sm"
            >
              应用筛选
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow space-y-6">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative flex items-center">
          <SearchIcon className="absolute left-4 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="搜索商户名..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:ring-2 focus:ring-orange-500"
          />
          <button
            type="submit"
            className="absolute right-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-1.5 rounded-lg font-medium transition-colors text-sm"
          >
            搜索
          </button>
        </form>

        {/* Results */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            {query ? `"${query}" 的搜索结果` : '全部商户'}
            <span className="text-gray-500 text-sm font-normal ml-2">共找到 {merchants.length} 家商户</span>
          </h2>

          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
          ) : merchants.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <SearchIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p>没有找到匹配的商户，请尝试其他关键词或分类</p>
            </div>
          ) : (
            <div className="space-y-4">
              {merchants.map((merchant) => (
                <div 
                  key={merchant.id} 
                  onClick={() => navigate(`/merchant/${merchant.id}`)}
                  className="flex flex-col sm:flex-row gap-4 p-4 border border-gray-100 rounded-xl hover:shadow-md transition-shadow cursor-pointer group"
                >
                  <div className="w-full sm:w-48 h-32 shrink-0 rounded-lg overflow-hidden">
                    <img 
                      src={merchant.cover_image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b'} 
                      alt={merchant.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  
                  <div className="flex-grow flex flex-col py-1">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="text-lg font-bold text-gray-900 group-hover:text-orange-500 transition-colors">{merchant.name}</h3>
                    </div>
                    
                    <div className="flex items-center gap-3 mb-2">
                      <div className="flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded text-orange-600 text-sm font-medium">
                        <Star className="w-3.5 h-3.5 fill-orange-500" />
                        {merchant.rating.toFixed(1)}
                      </div>
                      <span className="text-sm text-gray-500">{merchant.review_count} 条评价</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                      <span className="bg-gray-100 px-2 py-0.5 rounded">{merchant.category?.name || '未知分类'}</span>
                      <span>{merchant.price_range}</span>
                    </div>
                    
                    <div className="mt-auto flex items-start gap-1.5 text-sm text-gray-500">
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
    </div>
  );
}