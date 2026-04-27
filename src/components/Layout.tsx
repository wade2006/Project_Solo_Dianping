import { Outlet, Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useEffect } from 'react';
import { Store, User, LogOut, Settings, BookOpen } from 'lucide-react';

export default function Layout() {
  const { user, initialize, signOut, loading } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  const role = user?.user_metadata?.role || 'user';

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 font-sans">
      {/* Navbar */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-orange-500 hover:text-orange-600 transition-colors">
            <Store className="w-8 h-8" />
            <span className="text-xl font-bold tracking-tight">大众点评</span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link to="/learn/bubble-sort" className="hidden md:inline-flex items-center gap-2 text-gray-600 hover:text-orange-500 transition-colors font-medium">
              <BookOpen className="w-4 h-4" />
              冒泡排序
            </Link>
            {user ? (
              <div className="flex items-center gap-4">
                <Link to="/profile" className="flex items-center gap-2 text-gray-600 hover:text-orange-500 transition-colors">
                  {user.user_metadata?.avatar_url ? (
                    <img src={user.user_metadata.avatar_url} alt="avatar" className="w-8 h-8 rounded-full object-cover border border-gray-200" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                      <User className="w-5 h-5 text-gray-500" />
                    </div>
                  )}
                  <span className="hidden md:inline font-medium">{user.user_metadata?.nickname || '用户'}</span>
                </Link>
                {role === 'admin' && (
                  <Link to="/admin" className="text-gray-600 hover:text-orange-500" title="后台管理">
                    <Settings className="w-5 h-5" />
                  </Link>
                )}
                <button
                  onClick={signOut}
                  className="flex items-center gap-1 text-gray-600 hover:text-red-500 transition-colors"
                  title="退出登录"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link to="/login" className="text-gray-600 font-medium hover:text-orange-500 transition-colors">登录</Link>
                <Link
                  to="/register"
                  className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-full font-medium transition-colors shadow-sm"
                >
                  注册
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-6xl mx-auto px-4 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8 mt-auto">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500">
          <p>© {new Date().getFullYear()} 大众点评平台. All rights reserved.</p>
          <div className="mt-4 flex justify-center gap-6">
            <a href="#" className="hover:text-orange-500 transition-colors">关于我们</a>
            <a href="#" className="hover:text-orange-500 transition-colors">联系方式</a>
            <a href="#" className="hover:text-orange-500 transition-colors">服务条款</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
