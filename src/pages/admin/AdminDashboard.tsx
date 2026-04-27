import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Store, MessageSquare, Check, X, ShieldAlert } from 'lucide-react';

interface AdminReview {
  id: string;
  content: string;
  rating: number;
  is_approved: boolean;
  created_at: string;
  merchant: { name: string };
}

interface AdminMerchant {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'reviews' | 'merchants'>('reviews');
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [merchants, setMerchants] = useState<AdminMerchant[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    if (activeTab === 'reviews') {
      const { data } = await supabase
        .from('reviews')
        .select('id, content, rating, is_approved, created_at, merchant:merchants(name)')
        .order('created_at', { ascending: false });
      if (data) setReviews(data as unknown as AdminReview[]);
    } else {
      const { data } = await supabase
        .from('merchants')
        .select('id, name, is_active, created_at')
        .order('created_at', { ascending: false });
      if (data) setMerchants(data as AdminMerchant[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const toggleReviewApproval = async (id: string, currentStatus: boolean) => {
    await supabase.from('reviews').update({ is_approved: !currentStatus }).eq('id', id);
    fetchData();
  };

  const toggleMerchantActive = async (id: string, currentStatus: boolean) => {
    await supabase.from('merchants').update({ is_active: !currentStatus }).eq('id', id);
    fetchData();
  };

  const deleteReview = async (id: string) => {
    if (confirm('确定删除该评论吗？')) {
      await supabase.from('reviews').delete().eq('id', id);
      fetchData();
    }
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-6">
      {/* Sidebar */}
      <div className="w-full md:w-64 shrink-0">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
          <div className="p-6 bg-gray-900 text-white">
            <div className="flex items-center gap-2 font-bold text-lg mb-1">
              <ShieldAlert className="w-5 h-5 text-orange-500" />
              后台管理
            </div>
            <p className="text-gray-400 text-sm">系统管理员控制台</p>
          </div>
          <div className="p-2 space-y-1">
            <button
              onClick={() => setActiveTab('reviews')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'reviews' ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              评论管理
            </button>
            <button
              onClick={() => setActiveTab('merchants')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'merchants' ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Store className="w-4 h-4" />
              商户管理
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-900">
            {activeTab === 'reviews' ? '评论审核与管理' : '商户信息管理'}
          </h2>
          <button onClick={fetchData} className="text-sm text-orange-500 hover:underline">
            刷新数据
          </button>
        </div>

        <div className="p-0 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
          ) : activeTab === 'reviews' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-sm border-b border-gray-100">
                  <th className="p-4 font-medium">内容</th>
                  <th className="p-4 font-medium w-32">商户</th>
                  <th className="p-4 font-medium w-24">评分</th>
                  <th className="p-4 font-medium w-24">状态</th>
                  <th className="p-4 font-medium w-48">操作</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-gray-100">
                {reviews.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/50">
                    <td className="p-4 text-gray-800"><p className="line-clamp-2">{r.content}</p></td>
                    <td className="p-4 text-gray-600">{r.merchant?.name}</td>
                    <td className="p-4 text-orange-500 font-medium">{r.rating} 星</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${r.is_approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {r.is_approved ? '已展示' : '待审核'}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => toggleReviewApproval(r.id, r.is_approved)}
                          className={`p-1.5 rounded ${r.is_approved ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200' : 'bg-green-100 text-green-600 hover:bg-green-200'}`}
                          title={r.is_approved ? '下架' : '通过'}
                        >
                          {r.is_approved ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                        </button>
                        <button onClick={() => deleteReview(r.id)} className="p-1.5 rounded bg-red-100 text-red-600 hover:bg-red-200">
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {reviews.length === 0 && (
                  <tr><td colSpan={5} className="p-8 text-center text-gray-500">暂无评论数据</td></tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-sm border-b border-gray-100">
                  <th className="p-4 font-medium">商户名称</th>
                  <th className="p-4 font-medium w-40">入驻时间</th>
                  <th className="p-4 font-medium w-24">状态</th>
                  <th className="p-4 font-medium w-32">操作</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-gray-100">
                {merchants.map(m => (
                  <tr key={m.id} className="hover:bg-gray-50/50">
                    <td className="p-4 font-medium text-gray-900">{m.name}</td>
                    <td className="p-4 text-gray-500">{new Date(m.created_at).toLocaleDateString()}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${m.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {m.is_active ? '营业中' : '已停业'}
                      </span>
                    </td>
                    <td className="p-4">
                      <button 
                        onClick={() => toggleMerchantActive(m.id, m.is_active)}
                        className={`px-3 py-1.5 rounded text-xs font-medium ${m.is_active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
                      >
                        {m.is_active ? '强制停业' : '恢复营业'}
                      </button>
                    </td>
                  </tr>
                ))}
                {merchants.length === 0 && (
                  <tr><td colSpan={4} className="p-8 text-center text-gray-500">暂无商户数据</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}