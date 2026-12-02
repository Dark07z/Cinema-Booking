import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { Mail, Lock, LogIn } from 'lucide-react';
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
      <div className="w-full max-w-md bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow corner */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-brand/10 rounded-full blur-2xl pointer-events-none" />

        {/* Brand header */}
        <div className="text-center mb-8">
          <img
            src="/Logo_PTIT_University.png"
            alt="PTIT"
            className="w-16 h-16 object-contain mx-auto mb-3 rounded-xl"
          />
          <h2 className="text-2xl font-extrabold text-ink tracking-tight">
            Đăng Nhập PTIT CINEMA
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Trung tâm Chiếu phim Quốc gia - Đặt vé nhanh & Tích lũy điểm
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1.5">
              Email đăng ký
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-elevated border border-border-strong text-sm text-ink placeholder-ink-muted focus:outline-none focus:border-brand-hover transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-ink-soft">
                Mật khẩu
              </label>
              <Link
                to="/forgot-password"
                className="text-[11px] text-brand-ink hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-elevated border border-border-strong text-sm text-ink placeholder-ink-muted focus:outline-none focus:border-brand-hover transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-brand to-brand-hover hover:from-brand-hover hover:to-brand disabled:opacity-50 text-ink shadow-lg shadow-brand/30 transition-all flex items-center justify-center gap-2 mt-6"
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
        <div className="mt-8 pt-4 border-t border-border-subtle text-center text-xs text-ink-muted">
          <span>Chưa có tài khoản thành viên? </span>
          <Link
            to={`/register?redirect=${encodeURIComponent(redirect)}`}
            className="font-bold text-brand-ink hover:underline"
          >
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
