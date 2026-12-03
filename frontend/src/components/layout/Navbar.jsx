import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Ticket,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  ChevronDown,
  Menu,
  X,
  CreditCard,
  Award,
} from 'lucide-react';
import { authApi } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isStaff = user?.role === 'staff';

  const handleLogout = async () => {
    await authApi.logout();
    logout();
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navLinks = [
    { name: 'Trang chủ', path: '/' },
    { name: 'Lịch chiếu', path: '/showtimes' },
    { name: 'Phim', path: '/movies' },
    { name: 'Giá vé', path: '/pricing' },
  ];

  const getTierColor = (tier) => {
    switch (tier) {
      case 'platinum':
        return 'bg-purple-950 text-purple-300 border-purple-500/40';
      case 'gold':
        return 'bg-amber-950 text-amber-300 border-amber-500/40';
      case 'silver':
        return 'bg-slate-800 text-slate-300 border-slate-500/40';
      default:
        return 'bg-rose-950 text-rose-300 border-rose-500/40';
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0C0F14]/90 backdrop-blur-md border-b border-slate-800/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link to={isStaff ? '/staff/check-in' : '/'} className="flex items-center gap-3.5 group">
          <img
            src="/Logo_PTIT_University.png"
            alt="PTIT Cinema"
            className="h-11 w-auto object-contain group-hover:scale-105 transition-transform"
          />
          <div>
            <div className="font-extrabold text-lg sm:text-xl tracking-tight flex items-center gap-1.5">
              <span className="text-[#E01B22]">PTIT</span>
              <span className="font-bold text-white">CINEMA</span>
            </div>
            <div className="text-[10px] sm:text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Trung tâm chiếu phim PTIT
            </div>
          </div>
        </Link>

        {!isStaff && (
          <nav className="hidden md:flex items-center gap-8 lg:gap-10">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'text-rose-500 after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-rose-500 after:rounded-full'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#141a29] border border-slate-700/60 hover:border-rose-500/50 transition-all text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-rose-600 flex items-center justify-center font-bold text-white text-xs shadow">
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-slate-200 truncate max-w-[120px]">
                    {user.name}
                  </div>
                  {isStaff ? (
                    <div className="inline-block text-[10px] px-1.5 py-0.5 rounded border font-semibold uppercase tracking-wider bg-emerald-950 text-emerald-300 border-emerald-500/40">
                      STAFF
                    </div>
                  ) : (
                    <div
                      className={`inline-block text-[10px] px-1.5 py-0.5 rounded border font-semibold uppercase tracking-wider ${getTierColor(
                        user.membershipTier
                      )}`}
                    >
                      {user.membershipTier || 'MEMBER'}
                    </div>
                  )}
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {dropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-60 bg-[#141a29] border border-slate-700/80 rounded-xl shadow-2xl py-2 z-50"
                  onClick={() => setDropdownOpen(false)}
                >
                  <div className={`px-4 py-2 ${!isStaff ? 'border-b border-slate-800' : ''}`}>
                    <p className="text-xs text-slate-400">Đăng nhập với tư cách</p>
                    <p className="text-sm font-semibold text-white truncate">{user.email}</p>
                    {!isStaff && (
                      <div className="mt-1 flex items-center gap-2 text-xs text-amber-400 font-medium">
                        <Award className="w-3.5 h-3.5" />
                        <span>{user.loyaltyPoints || 0} điểm tích lũy</span>
                      </div>
                    )}
                  </div>

                  {!isStaff && (
                    <div className="py-1">
                      <Link
                        to="/my-bookings"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800/60"
                      >
                        <Ticket className="w-4 h-4 text-rose-400" />
                        <span>Vé của tôi</span>
                      </Link>
                      <Link
                        to="/profile?tab=membership"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800/60"
                      >
                        <CreditCard className="w-4 h-4 text-amber-400" />
                        <span>Thẻ thành viên</span>
                      </Link>
                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800/60"
                      >
                        <UserIcon className="w-4 h-4 text-sky-400" />
                        <span>Tài khoản cá nhân</span>
                      </Link>
                    </div>
                  )}

                  {user.role === 'admin' && (
                    <div className="py-1 border-t border-slate-800">
                      <Link
                        to="/admin/dashboard"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-400 hover:bg-slate-800/60"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Bảng điều khiển Admin</span>
                      </Link>
                    </div>
                  )}

                  <div className="pt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-sm font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-600/20 transition-all"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-full text-sm font-semibold text-white bg-[#1a1d24] border border-slate-700/60 hover:bg-[#222630] hover:border-slate-500 transition-all"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#0d121e] px-4 py-4 space-y-2">
          {!isStaff &&
            navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg text-base font-medium transition-colors ${
                  location.pathname === link.path
                    ? 'text-rose-500 bg-rose-600/15'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {link.name}
              </Link>
            ))}
          {user?.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-semibold text-purple-400 hover:bg-purple-950/40"
            >
              Quản trị Admin
            </Link>
          )}
          {isStaff && (
            <Link
              to="/staff/check-in"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-semibold text-emerald-400 hover:bg-emerald-950/40"
            >
              Soát vé tại rạp
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
