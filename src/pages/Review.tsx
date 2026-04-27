import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';

export default function Review() {
  const { merchantId } = useParams<{ merchantId: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  
  const [merchantName, setMerchantName] = useState('');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchMerchant() {
      if (!merchantId) return;
      const { data } = await supabase.from('merchants').select('name').eq('id', merchantId).single();
      if (data) setMerchantName(data.name);
    }
    fetchMerchant();
  }, [merchantId]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    // 模拟图片上传，实际应用中应上传到 Supabase Storage
    const files = e.target.files;
    if (!files) return;
    
    // 使用本地对象 URL 模拟预览
    const newImages = Array.from(files).map(file => URL.createObjectURL(file));
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('请先登录');
      return;
    }
    if (rating === 0) {
      alert('请选择评分');
      return;
    }
    
    setLoading(true);
    
    // 在真实场景中，这里的 images 应该是上传到 Storage 后返回的公网 URL
    // 这里为了演示，如果是 blob url，我们替换为随机占位图以避免跨设备失效
    const finalImages = images.map(img => 
      img.startsWith('blob:') 
        ? `https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80` 
        : img
    );

    const { error } = await supabase.from('reviews').insert([{
      merchant_id: merchantId,
      user_id: user.id,
      rating,
      content,
      images: finalImages,
      is_approved: true // 默认直接通过，为了演示方便
    }]);

    if (error) {
      alert('提交失败：' + error.message);
      setLoading(false);
    } else {
      // 更新商户的评价数量和平均分（为了简化，真实环境可以用触发器实现）
      alert('评价提交成功！');
      navigate(`/merchant/${merchantId}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        写评价 <span className="text-gray-500 font-normal text-lg ml-2">{merchantName}</span>
      </h1>

      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* 评分 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">总体评价</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-1 focus:outline-none"
                >
                  <Star 
                    className={`w-10 h-10 transition-colors ${
                      star <= (hoverRating || rating) ? 'fill-orange-500 text-orange-500' : 'text-gray-300'
                    }`} 
                  />
                </button>
              ))}
              <span className="ml-3 text-gray-500 text-sm">
                {rating === 1 && '很差'}
                {rating === 2 && '一般'}
                {rating === 3 && '还不错'}
                {rating === 4 && '很好'}
                {rating === 5 && '非常好'}
              </span>
            </div>
          </div>

          {/* 评价内容 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">评价内容</label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="菜品口味如何，环境怎么样，服务状态好吗？"
              className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 resize-none"
            />
          </div>

          {/* 图片上传 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">上传图片 (可选)</label>
            <div className="flex flex-wrap gap-4">
              {images.map((img, idx) => (
                <div key={idx} className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200 group">
                  <img src={img} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              
              {images.length < 9 && (
                <label className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-500 hover:border-orange-500 hover:text-orange-500 transition-colors cursor-pointer bg-gray-50">
                  <Upload className="w-6 h-6 mb-1" />
                  <span className="text-xs">上传</span>
                  <input 
                    type="file" 
                    accept="image/*" 
                    multiple 
                    className="hidden" 
                    onChange={handleImageUpload}
                  />
                </label>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-2">最多上传 9 张图片</p>
          </div>

          <div className="pt-4 border-t border-gray-100 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-6 py-2 border border-gray-300 rounded-full text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading || rating === 0 || !content.trim()}
              className="px-8 py-2 bg-orange-500 text-white rounded-full font-medium hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '发布中...' : '发布评价'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}