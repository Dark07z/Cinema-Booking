import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import {
  LayoutDashboard,
  Film,
  Calendar,
  Building2,
  Ticket,
  CreditCard,
  QrCode,
  ArrowLeft,
  ShieldAlert,
  Users,
} from 'lucide-react';

export default function AdminLayout() {
  const { user, isAuthenticated } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#121826] border border-rose-500/40 rounded-3xl p-8 text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-white">Quyền Truy Cập Bị Từ Chối</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Khu vực này chỉ dành riêng cho tài khoản Quản trị viên (Admin). Bạn không có quyền truy cập trang này.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-lg transition-all"
          >
            Quay Về Trang Chủ
          </Link>
        </div>
      </div>
    );
  }

  const menuItems = [
    { name: 'Tổng quan (Dashboard)', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Quản lý Phim', path: '/admin/movies', icon: Film },
    { name: 'Quản lý Lịch chiếu', path: '/admin/showtimes', icon: Calendar },
    { name: 'Quản lý Rạp & Phòng', path: '/admin/cinemas', icon: Building2 },
    { name: 'Quản lý Đặt vé', path: '/admin/bookings', icon: Ticket },
    { name: 'Giao dịch VNPay', path: '/admin/transactions', icon: CreditCard },
    { name: 'Quản lý Người dùng', path: '/admin/users', icon: Users },
    { name: 'Soát vé tại rạp', path: '/staff/check-in', icon: QrCode },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0a0d16]">
      <aside className="w-full md:w-64 bg-[#0e1320] border-r border-slate-800 p-4 md:p-6 shrink-0">
        <div className="mb-6 flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-400">
              PANEL QUẢN TRỊ
            </span>
            <h2 className="font-extrabold text-base text-white">PTIT ADMIN</h2>
          </div>
          <Link
            to="/"
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
            title="Về Website Khách Hàng"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 p-4 sm:p-8 lg:p-10 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
