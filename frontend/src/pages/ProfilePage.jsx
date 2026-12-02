import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import {
  User,
  Lock,
  CreditCard,
  Save,
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'profile';

  const [activeTab, setActiveTab] = useState(initialTab);
  const { user, updateUser } = useAuthStore();

  // Profile Form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '',
    gender: user?.gender || 'male',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password Form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  // Membership Data Query
  const { data: membership } = useQuery({
    queryKey: ['membership'],
    queryFn: authApi.getMyMembership,
    enabled: activeTab === 'membership',
  });

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updatedUser = await authApi.updateProfile(profileForm);
      updateUser(updatedUser);
      toast.success('Cập nhật thông tin thành công!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cập nhật thất bại.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      toast.error('Mật khẩu mới và xác nhận không khớp.');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    setSavingPassword(true);
    try {
      await authApi.changePassword(passwordForm);
      toast.success('Đổi mật khẩu thành công!');
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Đổi mật khẩu thất bại.');
    } finally {
      setSavingPassword(false);
    }
  };

  const tierLimits = {
    member: 2000000,
    silver: 5000000,
    gold: 10000000,
    platinum: 10000000,
  };

  const currentSpent = membership?.totalSpent || user?.totalSpent || 0;
  const currentTier = membership?.tier || user?.membershipTier || 'member';
  const nextTarget = tierLimits[currentTier] || 2000000;
  const progressPercent = Math.min(100, Math.round((currentSpent / nextTarget) * 100));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Tài Khoản Cá Nhân
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Quản lý thông tin cá nhân, bảo mật mật khẩu và theo dõi quyền lợi hội viên NCC.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Tabs Navigation */}
        <div className="lg:col-span-1 space-y-2">
          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all text-left ${
              activeTab === 'profile'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                : 'bg-[#121826] text-slate-300 hover:bg-slate-800'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Thông tin cá nhân</span>
          </button>

          <button
            onClick={() => setActiveTab('membership')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all text-left ${
              activeTab === 'membership'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                : 'bg-[#121826] text-slate-300 hover:bg-slate-800'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Thẻ & Điểm hội viên</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all text-left ${
              activeTab === 'security'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                : 'bg-[#121826] text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>

        {/* Right Content Panel */}
        <div className="lg:col-span-3">
          {/* TAB 1: PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-[#121826] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-6 pb-3 border-b border-slate-800">
                Chỉnh Sửa Hồ Sơ Cá Nhân
              </h3>

              <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, name: e.target.value })
                    }
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Email (Không thể thay đổi)
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033]/50 border border-slate-800 text-sm text-slate-400 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phone: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Ngày sinh
                    </label>
                    <input
                      type="date"
                      value={profileForm.dateOfBirth}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, dateOfBirth: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Giới tính
                    </label>
                    <select
                      value={profileForm.gender}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, gender: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500"
                    >
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                      <option value="other">Khác</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 rounded-xl font-bold text-sm bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white shadow-lg transition-all flex items-center gap-2 mt-6"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingProfile ? 'Đang lưu...' : 'Lưu Thay Đổi'}</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: MEMBERSHIP */}
          {activeTab === 'membership' && (
            <div className="space-y-6">
              {/* Membership Card Graphic */}
              <div className="relative rounded-3xl p-8 bg-gradient-to-tr from-slate-900 via-rose-950 to-slate-900 border border-rose-500/30 shadow-2xl overflow-hidden">
                <div className="flex justify-between items-start mb-12">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-rose-400 font-extrabold">
                      THẺ HỘI VIÊN ĐIỆN TỬ
                    </p>
                    <h3 className="text-2xl font-extrabold text-white mt-1">
                      {membership?.name || user?.name}
                    </h3>
                    <p className="text-xs text-slate-400">{membership?.email || user?.email}</p>
                  </div>
                  <div className="px-3.5 py-1.5 rounded-xl border font-extrabold text-xs tracking-wider uppercase bg-amber-500/20 text-amber-300 border-amber-500/40 shadow">
                    HẠNG {currentTier.toUpperCase()}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-800">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Điểm tích lũy:</span>
                    <span className="font-extrabold text-2xl text-amber-400">
                      {membership?.loyaltyPoints ?? user?.loyaltyPoints ?? 0}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 block">Tổng chi tiêu:</span>
                    <span className="font-extrabold text-lg text-white">
                      {formatCurrency(currentSpent)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 block">Hội viên từ:</span>
                    <span className="font-semibold text-xs text-slate-300">
                      {formatDate(membership?.memberSince || user?.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Progress bar to next tier */}
                {membership?.nextTier && (
                  <div className="mt-6 pt-4 border-t border-slate-800/80">
                    <div className="flex justify-between text-xs text-slate-300 mb-2">
                      <span>Tiến trình nâng hạng <strong>{membership.nextTier.toUpperCase()}</strong>:</span>
                      <span>Còn thiếu <strong>{formatCurrency(membership.amountNeeded)}</strong></span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full transition-all duration-500"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Tier comparison table */}
              <div className="bg-[#121826] border border-slate-800 rounded-3xl p-6 sm:p-8">
                <h4 className="font-bold text-white text-base mb-4">
                  Quyền Lợi Các Hạng Hội Viên NCC
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs text-slate-300">
                  <div className="p-4 rounded-2xl bg-[#172033] border border-slate-700/60">
                    <span className="font-extrabold text-white block mb-1">MEMBER</span>
                    <p className="text-slate-400 text-[11px] mb-2">Đăng ký mới</p>
                    <ul className="space-y-1 text-slate-300">
                      <li>• Tích điểm 5% giá vé</li>
                      <li>• Tặng bắp nước sinh nhật</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#172033] border border-slate-500/60">
                    <span className="font-extrabold text-slate-200 block mb-1">SILVER</span>
                    <p className="text-slate-400 text-[11px] mb-2">Chi tiêu từ 2.000.000đ</p>
                    <ul className="space-y-1 text-slate-300">
                      <li>• Tích điểm 7% giá vé</li>
                      <li>• Giảm 10% bắp nước</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/40">
                    <span className="font-extrabold text-amber-400 block mb-1">GOLD</span>
                    <p className="text-slate-400 text-[11px] mb-2">Chi tiêu từ 5.000.000đ</p>
                    <ul className="space-y-1 text-slate-300">
                      <li>• Tích điểm 10% giá vé</li>
                      <li>• Tặng 2 vé 2D miễn phí</li>
                      <li>• Giảm 15% bắp nước</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-purple-950/20 border border-purple-500/40">
                    <span className="font-extrabold text-purple-300 block mb-1">PLATINUM</span>
                    <p className="text-slate-400 text-[11px] mb-2">Chi tiêu từ 10.000.000đ</p>
                    <ul className="space-y-1 text-slate-300">
                      <li>• Tích điểm 15% giá vé</li>
                      <li>• Tặng 4 vé 2D/3D miễn phí</li>
                      <li>• Lối đi ưu tiên tại quầy</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SECURITY / CHANGE PASSWORD */}
          {activeTab === 'security' && (
            <div className="bg-[#121826] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-6 pb-3 border-b border-slate-800">
                Đổi Mật Khẩu
              </h3>

              <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Mật khẩu hiện tại *
                  </label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        currentPassword: e.target.value,
                      })
                    }
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Mật khẩu mới *
                  </label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        newPassword: e.target.value,
                      })
                    }
                    placeholder="Tối thiểu 6 ký tự"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Xác nhận mật khẩu mới *
                  </label>
                  <input
                    type="password"
                    value={passwordForm.confirmNewPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        confirmNewPassword: e.target.value,
                      })
                    }
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-6 py-2.5 rounded-xl font-bold text-sm bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white shadow-lg transition-all flex items-center gap-2 mt-6"
                >
                  <Lock className="w-4 h-4" />
                  <span>{savingPassword ? 'Đang đổi...' : 'Cập Nhật Mật Khẩu'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
