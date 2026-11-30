import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function ProtectedRoute({ children, allowedRoles = null }) {
  const location = useLocation();
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    const redirectUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirectUrl}`} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#121826] border border-rose-500/40 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto border border-rose-500/30">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-white">Quyền Truy Cập Bị Từ Chối</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Tài khoản của bạn ({user.role}) không có quyền truy cập vào phân hệ này. Khu vực này chỉ dành riêng cho {allowedRoles.join(', ').toUpperCase()}.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-block px-6 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-lg transition-all"
            >
              Quay Về Trang Chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
