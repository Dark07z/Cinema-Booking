import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { Film, Mail, Lock, LogIn } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/'; 

  const setAuth = useAuthStore((state) => state.setAuth);  // lấy hàm setAuth từ store để cập nhật thông tin người dùng và token sau khi đăng nhập thành công

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Vui lòng điền đầy đủ email và mật khẩu.');
      return;
    }

    setLoading(true); // Bắt đầu quá trình đăng nhập, đặt trạng thái loading thành true để hiển thị thông báo đang xử lý
    try {
      const data = await authApi.login({ email, password }); // auth
      setAuth({ //setAuth ở đây dùng để cập nhật thông tin người dùng và token vào store sau khi đăng nhập thành công.
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      toast.success(data.message || 'Đăng nhập thành công!');
      const roleRedirect = {
        staff: '/staff/check-in',
        admin: '/admin/dashboard',
      }[data.user?.role];
      navigate(roleRedirect || redirect);
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.';
      toast.error(msg);
    } finally {
      setLoading(false); // Kết thúc quá trình đăng nhập, đặt trạng thái loading thành false để ẩn thông báo đang xử lý
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#121826] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow corner */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-rose-600/10 rounded-full blur-2xl pointer-events-none" />

        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-700 to-amber-500 mx-auto flex items-center justify-center shadow-lg shadow-rose-600/30 mb-3">
            <Film className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            Đăng Nhập NCC CINEMA
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Trung tâm Chiếu phim Quốc gia - Đặt vé nhanh & Tích lũy điểm
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Email đăng ký
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                Mật khẩu
              </label>
              <Link
                to="/forgot-password"
                className="text-[11px] text-rose-400 hover:text-rose-300 hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 disabled:opacity-50 text-white shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center gap-2 mt-6"
          >
            {loading ? (
              <span>Đang kiểm tra...</span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Đăng Nhập</span>
              </>
            )}
          </button>
        </form>

        {/* Footer links */}
        <div className="mt-8 pt-4 border-t border-slate-800 text-center text-xs text-slate-400">
          <span>Chưa có tài khoản thành viên? </span>
          <Link
            to={`/register?redirect=${encodeURIComponent(redirect)}`}
            className="font-bold text-rose-400 hover:underline"
          >
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
