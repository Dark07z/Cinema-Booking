import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';
import {
  LayoutDashboard,
  Film,
  Calendar,
  Building2,
  Ticket,
  CreditCard,
  Users,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const MENU_ITEMS = [
  { name: 'Tổng quan', path: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Phim', path: '/admin/movies', icon: Film },
  { name: 'Lịch chiếu', path: '/admin/showtimes', icon: Calendar },
  { name: 'Rạp & Phòng', path: '/admin/cinemas', icon: Building2 },
  { name: 'Đặt vé', path: '/admin/bookings', icon: Ticket },
  { name: 'Giao dịch VNPay', path: '/admin/transactions', icon: CreditCard },
  { name: 'Người dùng', path: '/admin/users', icon: Users },
];

export default function AdminLayout() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authApi.logout();
    } finally {
      logout();
      queryClient.clear();
      setMobileNavOpen(false);
      setLoggingOut(false);
      toast.success('Đã đăng xuất');
      navigate('/login', { replace: true });
    }
  };

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-admin-canvas">
        <div className="max-w-md w-full bg-admin-surface border border-admin-border rounded-lg p-7 text-center space-y-4">
          <h2 className="text-lg font-bold text-admin-ink">Không có quyền truy cập</h2>
          <p className="text-xs text-admin-ink-soft leading-relaxed">
            Khu vực này chỉ dành cho tài khoản Quản trị viên (Admin).
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2 rounded-md font-semibold text-xs bg-admin-accent hover:bg-admin-accent-hover text-white transition-colors"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-admin-canvas text-admin-ink">
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-admin-sidebar border-b border-admin-border">
        <h2 className="font-bold text-sm text-admin-ink tracking-tight">PTIT Admin</h2>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="px-2.5 py-1.5 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink-soft hover:text-admin-ink"
          >
            Trang chủ
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className="p-1.5 rounded-md bg-admin-elevated border border-admin-border text-admin-ink-soft hover:text-admin-ink"
            aria-label="Mở menu quản trị"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <aside
        className={`${
          mobileNavOpen ? 'block' : 'hidden'
        } md:flex md:flex-col w-full md:w-60 bg-admin-sidebar border-b md:border-b-0 md:border-r border-admin-border p-4 shrink-0`}
      >
        <div className="hidden md:flex items-center justify-between pb-4 mb-4 border-b border-admin-border">
          <h2 className="font-bold text-base text-admin-ink tracking-tight">PTIT Admin</h2>
          <Link
            to="/"
            className="p-1.5 rounded-md bg-admin-elevated border border-admin-border text-admin-ink-soft hover:text-admin-ink transition-colors"
            title="Về website"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <nav className="space-y-1 flex-1">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors ${
                  isActive
                    ? 'bg-admin-accent text-white font-semibold'
                    : 'text-admin-ink-soft hover:text-admin-ink hover:bg-admin-elevated font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 pt-3 border-t border-admin-border space-y-3 text-[11px] text-admin-ink-muted">
          <div>
            <p className="font-medium text-admin-ink-soft truncate">{user?.name || 'Admin'}</p>
            <p className="truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium bg-admin-elevated border border-admin-border text-admin-ink-soft hover:text-admin-accent-ink hover:border-admin-accent/50 disabled:opacity-50 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
