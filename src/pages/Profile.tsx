import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, MessageSquare, Heart, Settings, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';

interface Review {
  id: string;
  rating: number;
  content: string;
  created_at: string;
  merchant: { id: string; name: string };
}

interface Favorite {
  id: string;
  merchant: {
    id: string;
    name: string;
    address: string;
    rating: number;
    cover_image: string;
  };
}

export default function Profile() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'reviews' | 'favorites'>('reviews');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUserData() {
      if (!user) return;
      setLoading(true);

      // Fetch Reviews
      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('id, rating, content, created_at, merchant:merchants(id, name)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (reviewsData) {
        setReviews(reviewsData as unknown as Review[]);
      }

      // Fetch Favorites
      const { data: favData } = await supabase
        .from('favorites')
        .select('id, merchant:merchants(id, name, address, rating, cover_image)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (favData) {
        setFavorites(favData as unknown as Favorite[]);
      }

      setLoading(false);
    }
    fetchUserData();
  }, [user]);

  if (!user) return null;

  const meta = user.user_metadata || {};

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Header */}
      <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row items-center md:items-start gap-6">
        <div className="w-24 h-24 shrink-0 rounded-full bg-orange-100 flex items-center justify-center overflow-hidden border-4 border-white shadow-md">
          {meta.avatar_url ? (
            <img src={meta.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <User className="w-12 h-12 text-orange-400" />
          )}
        </div>
        
        <div className="flex-grow text-center md:text-left">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{meta.nickname || '大众点评用户'}</h1>
          <p className="text-gray-500 text-sm mb-4">{user.email}</p>
          
          <div className="flex flex-wrap justify-center md:justify-start gap-4">
            <div className="bg-gray-50 px-4 py-2 rounded-lg text-center min-w-[100px]">
              <div className="text-xl font-bold text-gray-900">{reviews.length}</div>
              <div className="text-xs text-gray-500">条评价</div>
            </div>
            <div className="bg-gray-50 px-4 py-2 rounded-lg text-center min-w-[100px]">
              <div className="text-xl font-bold text-gray-900">{favorites.length}</div>
              <div className="text-xs text-gray-500">个收藏</div>
            </div>
          </div>
        </div>
        
        <button className="flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
          <Settings className="w-4 h-4" />
          编辑资料
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => setActiveTab('reviews')}
            className={`flex-1 py-4 font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'reviews' 
                ? 'text-orange-500 border-b-2 border-orange-500 bg-orange-50/50' 
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            我的评价
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`flex-1 py-4 font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'favorites' 
                ? 'text-orange-500 border-b-2 border-orange-500 bg-orange-50/50' 
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <Heart className="w-4 h-4" />
            我的收藏
          </button>
        </div>

        <div className="p-6 md:p-8">
          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
          ) : activeTab === 'reviews' ? (
            /* Reviews List */
            reviews.length === 0 ? (
              <div className="text-center py-12 text-gray-500">暂无评价记录</div>
            ) : (
              <div className="space-y-6">
                {reviews.map((review) => (
                  <div key={review.id} className="border-b border-gray-100 pb-6 last:border-0 last:pb-0">
                    <div className="flex justify-between items-start mb-2">
                      <Link to={`/merchant/${review.merchant?.id}`} className="font-bold text-gray-900 hover:text-orange-500 transition-colors">
                        {review.merchant?.name || '未知商户'}
                      </Link>
                      <span className="text-xs text-gray-500">{new Date(review.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center text-orange-500 text-sm mb-3">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-orange-500' : 'text-gray-300'}`} />
                      ))}
                    </div>
                    <p className="text-gray-700 text-sm">{review.content}</p>
                  </div>
                ))}
              </div>
            )
          ) : (
            /* Favorites List */
            favorites.length === 0 ? (
              <div className="text-center py-12 text-gray-500">暂无收藏记录</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favorites.map((fav) => (
                  <Link 
                    key={fav.id} 
                    to={`/merchant/${fav.merchant?.id}`}
                    className="flex gap-4 p-3 border border-gray-100 rounded-xl hover:shadow-md hover:border-orange-200 transition-all group"
                  >
                    <div className="w-24 h-24 shrink-0 rounded-lg overflow-hidden bg-gray-100">
                      <img 
                        src={fav.merchant?.cover_image || 'https://images.unsplash.com/photo-1514933651103-005eec06c04b'} 
                        alt={fav.merchant?.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex flex-col py-1">
                      <h3 className="font-bold text-gray-900 line-clamp-1 group-hover:text-orange-500 transition-colors">
                        {fav.merchant?.name || '未知商户'}
                      </h3>
                      <div className="flex items-center gap-1 text-orange-500 text-sm my-1">
                        <Star className="w-3.5 h-3.5 fill-orange-500" />
                        <span className="font-medium">{fav.merchant?.rating?.toFixed(1) || '0.0'}</span>
                      </div>
                      <div className="mt-auto flex items-start gap-1 text-xs text-gray-500">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{fav.merchant?.address}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}