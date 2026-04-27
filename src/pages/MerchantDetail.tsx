import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, MapPin, Phone, Clock, MessageSquare, Heart } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';

interface Merchant {
  id: string;
  name: string;
  description: string;
  address: string;
  phone: string;
  business_hours: string;
  rating: number;
  review_count: number;
  price_range: string;
  cover_image: string;
  category: { name: string };
}

interface Review {
  id: string;
  rating: number;
  content: string;
  images: string[];
  created_at: string;
  user_id: string;
  user_meta?: { nickname: string; avatar_url: string };
}

export default function MerchantDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!id) return;

      // 获取商户信息
      const { data: merchantData } = await supabase
        .from('merchants')
        .select('*, category:categories(name)')
        .eq('id', id)
        .single();
      
      if (merchantData) {
        setMerchant(merchantData as unknown as Merchant);
      }

      // 获取评论列表
      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('*')
        .eq('merchant_id', id)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (reviewsData) {
        // 为了展示用户昵称，我们需要通过 user_id 匹配，但由于我们没有 users 表而是直接用 auth.users 的元数据，
        // 在前端直接从 supabase auth 获取所有用户信息是不行的，所以简化处理或使用 edge function。
        // 在这里作为 Demo，我们可以直接展示，如果不涉及复杂的表连接。
        setReviews(reviewsData as Review[]);
      }

      // 检查是否已收藏
      if (user) {
        const { data: favData } = await supabase
          .from('favorites')
          .select('id')
          .eq('merchant_id', id)
          .eq('user_id', user.id)
          .single();
        
        if (favData) setIsFavorite(true);
      }

      setLoading(false);
    }
    fetchData();
  }, [id, user]);

  const toggleFavorite = async () => {
    if (!user) {
      alert('请先登录后再收藏');
      return;
    }
    
    if (isFavorite) {
      await supabase.from('favorites').delete().eq('merchant_id', id).eq('user_id', user.id);
      setIsFavorite(false);
    } else {
      await supabase.from('favorites').insert([{ merchant_id: id, user_id: user.id }]);
      setIsFavorite(true);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>;
  }

  if (!merchant) {
    return <div className="text-center py-20 text-gray-500">找不到该商户信息</div>;
  }

  return (
    <div className="space-y-6">
      {/* Merchant Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="h-64 sm:h-80 w-full overflow-hidden">
          <img 
            src={merchant.cover_image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b'} 
            alt={merchant.name} 
            className="w-full h-full object-cover"
          />
        </div>
        
        <div className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{merchant.name}</h1>
              <div className="flex items-center gap-4 text-sm mb-4">
                <div className="flex items-center gap-1 bg-orange-50 px-2 py-1 rounded text-orange-600 font-bold text-lg">
                  <Star className="w-5 h-5 fill-orange-500" />
                  {merchant.rating.toFixed(1)}
                </div>
                <span className="text-gray-500">{merchant.review_count} 条评价</span>
                <span className="text-gray-500">人均 {merchant.price_range}</span>
                <span className="bg-gray-100 px-2 py-1 rounded text-gray-600">{merchant.category?.name || '未知'}</span>
              </div>
            </div>
            
            <div className="flex gap-3 shrink-0">
              <button 
                onClick={toggleFavorite}
                className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-colors ${
                  isFavorite ? 'border-red-200 bg-red-50 text-red-500' : 'border-gray-200 hover:bg-gray-50 text-gray-600'
                }`}
              >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-red-500' : ''}`} />
                {isFavorite ? '已收藏' : '收藏'}
              </button>
              <Link 
                to={`/review/${merchant.id}`}
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-full font-medium transition-colors shadow-sm"
              >
                <MessageSquare className="w-5 h-5" />
                写评价
              </Link>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div className="space-y-3">
              <div className="flex items-start gap-3 text-gray-600">
                <MapPin className="w-5 h-5 shrink-0 text-gray-400 mt-0.5" />
                <span>{merchant.address}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-600">
                <Phone className="w-5 h-5 shrink-0 text-gray-400" />
                <span>{merchant.phone || '暂无联系电话'}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-600">
                <Clock className="w-5 h-5 shrink-0 text-gray-400" />
                <span>{merchant.business_hours || '暂无营业时间信息'}</span>
              </div>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-2">商户简介</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {merchant.description || '这家商户很懒，还没有写简介...'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">用户评价 ({reviews.length})</h2>
        
        {reviews.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p>还没有人写过评价，快来抢沙发吧！</p>
          </div>
        ) : (
          <div className="space-y-6">
            {reviews.map((review) => (
              <div key={review.id} className="border-b border-gray-100 pb-6 last:border-0 last:pb-0">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                      <img src={`https://ui-avatars.com/api/?name=User&background=random`} alt="avatar" />
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">匿名用户</div>
                      <div className="text-xs text-gray-500">{new Date(review.created_at).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className="flex items-center text-orange-500 text-sm">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-orange-500' : 'text-gray-300'}`} />
                    ))}
                  </div>
                </div>
                <p className="text-gray-700 leading-relaxed mb-3">
                  {review.content}
                </p>
                {review.images && review.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {review.images.map((img, idx) => (
                      <div key={idx} className="w-24 h-24 rounded-lg overflow-hidden border border-gray-200">
                        <img src={img} alt={`评价图片 ${idx + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}