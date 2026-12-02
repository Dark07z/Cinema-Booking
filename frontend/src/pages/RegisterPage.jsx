import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth';
import { User, Mail, Phone, Lock, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/login'; // searchParams.get('redirect') lấy giá trị của tham số "redirect" từ URL, nếu không có thì mặc định là '/login'. Điều này giúp xác định trang mà người dùng sẽ được chuyển hướng sau khi đăng ký thành công.

  const [formData, setFormData] = useState({ 
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false); 

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value }); 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Mật khẩu và xác nhận mật khẩu không khớp.');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register(formData);//await
      toast.success(res.message || 'Đăng ký tài khoản thành công! Vui lòng đăng nhập.');
      navigate(`/login?redirect=${encodeURIComponent(redirect)}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Brand header */}
        <div className="text-center mb-6">
          <img
            src="/Logo_PTIT_University.png"
            alt="PTIT"
            className="w-16 h-16 object-contain mx-auto mb-3 rounded-xl"
          />
          <h2 className="text-2xl font-extrabold text-ink tracking-tight">
            Đăng Ký Thành Viên
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Nhận ngay 100 điểm thưởng & ưu đãi giá vé độc quyền
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Họ và tên *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                name="name"
                placeholder="Nguyễn Văn A"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-elevated border border-border-strong text-sm text-ink placeholder-ink-muted focus:outline-none focus:border-brand-hover transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Email *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                name="email"
                placeholder="example@gmail.com"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-elevated border border-border-strong text-sm text-ink placeholder-ink-muted focus:outline-none focus:border-brand-hover transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Số điện thoại
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                name="phone"
                placeholder="0912345678"
                value={formData.phone}
                onChange={handleChange}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-elevated border border-border-strong text-sm text-ink placeholder-ink-muted focus:outline-none focus:border-brand-hover transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Mật khẩu *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                name="password"
                placeholder="Tối thiểu 6 ký tự"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-elevated border border-border-strong text-sm text-ink placeholder-ink-muted focus:outline-none focus:border-brand-hover transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Xác nhận mật khẩu *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                name="confirmPassword"
                placeholder="Nhập lại mật khẩu"
                value={formData.confirmPassword}
                onChange={handleChange}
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
              <span>Đang tạo tài khoản...</span>
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> 
                <span>Hoàn Tất Đăng Ký</span>
              </>
            )}
          </button>
        </form>

        {/* Footer links */}
        <div className="mt-6 pt-4 border-t border-border-subtle text-center text-xs text-ink-muted">
          <span>Đã có tài khoản? </span>
          <Link
            to={`/login?redirect=${encodeURIComponent(redirect)}`} 
            className="font-bold text-brand-ink hover:underline"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
