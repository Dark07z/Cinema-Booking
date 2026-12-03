import  { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query'; 
import { adminApi } from '../../api/admin'; 
import LoadingSpinner from '../../components/common/LoadingSpinner'; 
import Modal from '../../components/common/Modal'; 
import {
  Users,
  Search,
  Award,
  Trash2,
  RefreshCw,
  AlertCircle,
  Mail,
  UserPlus,
  Lock,
  Unlock,
} from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters'; 
import toast from 'react-hot-toast';

export default function AdminUsersPage() {
  const queryClient = useQueryClient(); 

  const [activeTab, setActiveTab] = useState('users');
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('');
  const [page, setPage] = useState(1); 

  // Edit Points Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [pointsForm, setPointsForm] = useState({ loyaltyPoints: 0, membershipTier: 'member' });
  const [submittingPoints, setSubmittingPoints] = useState(false);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: '', email: '', phone: '' });
  const [submittingStaff, setSubmittingStaff] = useState(false);

  // Query users
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-users', { activeTab, search, tier, page }], 
    queryFn: () =>
      adminApi.getUsers({
        search: search || undefined,
        role: activeTab === 'staff' ? 'staff' : 'user',
        tier: activeTab === 'users' ? tier || undefined : undefined,
        page,
        limit: 12, 
      }),
  });

  const users = data?.data || [];
  const totalPages = data?.totalPages || 1;

  // Open Edit Points Modal
  const handleOpenEditPoints = (user) => {
    setSelectedUser(user);
    setPointsForm({
      loyaltyPoints: user.loyaltyPoints || 0,
      membershipTier: user.membershipTier || 'member',
    });
    setModalOpen(true);
  };

  // Submit Edit Points
  const handleSubmitPoints = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    setSubmittingPoints(true);
    try {
      await adminApi.updateUserPoints(selectedUser._id, pointsForm);
      toast.success('Cập nhật điểm & hạng thẻ thành công!');
      queryClient.invalidateQueries(['admin-users']);
      setModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật điểm');
    } finally {
      setSubmittingPoints(false);
    }
  };

  // Delete User
  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa tài khoản "${name}"? Hành động này không thể hoàn tác.`)) return;

    try {
      await adminApi.deleteUser(id);
      toast.success(activeTab === 'staff' ? 'Đã xóa tài khoản nhân viên.' : 'Đã xóa tài khoản người dùng.');
      queryClient.invalidateQueries(['admin-users']);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa tài khoản.');
    }
  };

  const handleToggleUserLock = async (user) => {
    const isLocked = !user.isLocked;
    const action = isLocked ? 'khóa' : 'mở khóa';

    if (!window.confirm(`Bạn có chắc muốn ${action} tài khoản "${user.name}"?`)) return;

    try {
      await adminApi.setUserLock(user._id, isLocked);
      const accountType = activeTab === 'staff' ? 'nhân viên' : 'người dùng';
      toast.success(`Đã ${action} tài khoản ${accountType}.`);
      queryClient.invalidateQueries(['admin-users']);
    } catch (err) {
      toast.error(err.response?.data?.message || `Không thể ${action} tài khoản.`);
    }
  };

  const handleCreateStaff = async (event) => {
    event.preventDefault();
    setSubmittingStaff(true);

    try {
      await adminApi.createStaff(staffForm);
      toast.success('Đã cấp tài khoản Staff và gửi mã kích hoạt qua email.');
      setStaffForm({ name: '', email: '', phone: '' });
      setStaffModalOpen(false); 
      queryClient.invalidateQueries(['admin-users']);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cấp tài khoản Staff.');
    } finally {
      setSubmittingStaff(false);
    }
  };

  const handleResendStaffActivation = async (id) => {
    try {
      const result = await adminApi.resendStaffActivation(id);
      toast.success(result.message || 'Đã gửi lại mã kích hoạt.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi lại mã kích hoạt.');
    }
  };

  const getTierBadge = (t) => {
    switch (t) {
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Users className="w-8 h-8 text-purple-400" />
            <span>{activeTab === 'staff' ? 'Quản Lý Nhân Viên' : 'Quản Lý Người Dùng & Hội Viên'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {activeTab === 'staff'
              ? 'Quản lý tài khoản nhân viên và trạng thái kích hoạt.'
              : 'Tra cứu khách hàng, hạng thành viên và điều chỉnh điểm thưởng NCC.'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeTab === 'staff' && (
            <button
              onClick={() => setStaffModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-2 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Cấp tài khoản Staff</span>
            </button>
          )}
          <button
            onClick={() => refetch()}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#141a29] border border-slate-700 text-slate-200 hover:border-slate-500 flex items-center gap-2 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-800">
        <button
          type="button"
          onClick={() => {
            setActiveTab('users');
            setPage(1);
          }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'users'
              ? 'border-purple-500 text-white'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Người dùng
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('staff');
            setPage(1);
          }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'staff'
              ? 'border-emerald-500 text-white'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Nhân viên
        </button>
      </div>

      {/* Filter Row */}
      <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-wrap gap-4 items-center justify-between">
        <div className={`grid grid-cols-1 ${activeTab === 'users' ? 'sm:grid-cols-2' : ''} gap-3 w-full lg:w-auto`}>
          {/* Search */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tên, email, số điện thoại..."
              value={search}
              onChange={(e) => { 
                setSearch(e.target.value);
                setPage(1); 
              }}
              className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Tier Filter */}
          {activeTab === 'users' && (
            <select
              value={tier}
              onChange={(e) => {
                setTier(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Tất cả hạng thẻ --</option>
              <option value="member">Hạng Tiêu Chuẩn (Member)</option>
              <option value="silver">Hạng Bạc (Silver)</option>
              <option value="gold">Hạng Vàng (Gold)</option>
              <option value="platinum">Hạng Bạch Kim (Platinum)</option>
            </select>
          )}
        </div>

        <span className="text-xs text-slate-400">
          Tổng số {activeTab === 'staff' ? 'nhân viên' : 'người dùng'}:{' '}
          <strong>{data?.totalItems || 0}</strong>
        </span>
      </div>

      {/* Users Table */}
      {isLoading ? (
        <LoadingSpinner text={activeTab === 'staff' ? 'Đang tải danh sách nhân viên...' : 'Đang tải danh sách người dùng...'} />
      ) : isError ? (
        <div className="p-8 rounded-3xl bg-rose-950/20 border border-rose-500/40 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <h3 className="text-base font-bold text-white">
            Không Thể Tải Danh Sách {activeTab === 'staff' ? 'Nhân Viên' : 'Người Dùng'}
          </h3>
          <p className="text-xs text-rose-300">
            {error?.response?.data?.message || 'Lỗi kết nối máy chủ hoặc bạn chưa được cấp quyền Quản trị viên.'}
          </p>
          <button
            onClick={() => refetch()}
            className="px-5 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-lg transition-all"
          >
            Thử Lại
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16 bg-[#121826] rounded-2xl border border-slate-800">
          <p className="text-slate-400 text-sm">
            {activeTab === 'staff'
              ? 'Chưa có nhân viên nào phù hợp với tìm kiếm.'
              : 'Không tìm thấy người dùng nào phù hợp với bộ lọc.'}
          </p>
        </div>
      ) : (
        <div className="bg-[#121826] border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0e1320] text-slate-400 uppercase text-[10px]">
                  {activeTab === 'staff' ? (
                    <>
                      <th className="py-3.5 px-4">Nhân Viên</th>
                      <th className="py-3.5 px-4">Số Điện Thoại</th>
                      <th className="py-3.5 px-4">Vai Trò</th>
                      <th className="py-3.5 px-4">Ngày Tham Gia</th>
                    </>
                  ) : (
                    <>
                      <th className="py-3.5 px-4">Người Dùng</th>
                      <th className="py-3.5 px-4">Số Điện Thoại</th>
                      <th className="py-3.5 px-4">Hạng Thẻ</th>
                      <th className="py-3.5 px-4">Điểm Tích Lũy</th>
                      <th className="py-3.5 px-4">Tổng Chi Tiêu</th>
                      <th className="py-3.5 px-4">Ngày Tham Gia</th>
                    </>
                  )}
                  <th className="py-3.5 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-800/30 transition-colors">
                    {activeTab === 'staff' ? (
                      <>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-slate-800 flex items-center justify-center font-bold text-white text-xs shadow shrink-0">
                              {u.name?.charAt(0)?.toUpperCase() || 'S'}
                            </div>
                            <div>
                              <span className="font-bold text-white block">{u.name}</span>
                              <span className="text-[11px] text-slate-400">{u.email}</span>
                              {u.status === 'inactive' && (
                                <span className="mt-1 inline-block rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                  CHƯA KÍCH HOẠT
                                </span>
                              )}
                              {u.isLocked && (
                                <span className="mt-1 inline-block rounded-md border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                                  ĐÃ KHÓA
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300">
                          {u.phone || 'Chưa cập nhật'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-block px-2 py-1 rounded-lg border text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-400 border-emerald-500/40">
                            Staff
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                          {formatDate(u.createdAt)}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-slate-800 flex items-center justify-center font-bold text-white text-xs shadow shrink-0">
                              {u.name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <div>
                              <span className="font-bold text-white block">{u.name}</span>
                              <span className="text-[11px] text-slate-400">{u.email}</span>
                              {u.isLocked && (
                                <span className="mt-1 inline-block rounded-md border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                                  ĐÃ KHÓA
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300">
                          {u.phone || 'Chưa cập nhật'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getTierBadge(
                              u.membershipTier
                            )}`}
                          >
                            {u.membershipTier || 'member'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-amber-400">
                          {u.loyaltyPoints || 0} pts
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-white">
                          {formatCurrency(u.totalSpent || 0)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                          {formatDate(u.createdAt)}
                        </td>
                      </>
                    )}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {activeTab === 'staff' && u.status === 'inactive' && (
                          <button
                            onClick={() => handleResendStaffActivation(u._id)}
                            title="Gửi lại mã kích hoạt"
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                        )}
                        {activeTab === 'users' && (
                          <button
                            onClick={() => handleOpenEditPoints(u)}
                            title="Điều chỉnh điểm thưởng & hạng"
                            className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
                          >
                            <Award className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleUserLock(u)}
                          title={u.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            u.isLocked
                              ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                          }`}
                        >
                          {u.isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => handleDeleteUser(u._id, u.name)}
                          title={activeTab === 'staff' ? 'Xóa nhân viên' : 'Xóa tài khoản'}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-slate-800 bg-[#0e1320] text-xs">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-slate-300 hover:text-white"
              >
                Trang trước
              </button>
              <span className="text-slate-400">
                Trang <strong className="text-white">{page}</strong> / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-slate-300 hover:text-white"
              >
                Trang tiếp
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal Edit Points & Tier */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Điều Chỉnh Điểm Hội Viên: ${selectedUser?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitPoints} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Số điểm tích lũy (Loyalty Points)
            </label>
            <input
              type="number"
              min="0"
              value={pointsForm.loyaltyPoints}
              onChange={(e) =>
                setPointsForm({ ...pointsForm, loyaltyPoints: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-purple-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              * Điểm thưởng này dùng để quy đổi vé xem phim và bắp nước miễn phí.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Hạng thành viên NCC
            </label>
            <select
              value={pointsForm.membershipTier}
              onChange={(e) =>
                setPointsForm({ ...pointsForm, membershipTier: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-purple-500"
            >
              <option value="member">Thành viên Tiêu Chuẩn (Member)</option>
              <option value="silver">Hội viên Bạc (Silver)</option>
              <option value="gold">Hội viên Vàng (Gold)</option>
              <option value="platinum">Hội viên Bạch Kim (Platinum)</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submittingPoints}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/30"
            >
              {submittingPoints ? 'Đang lưu...' : 'Lưu Thay Đổi'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal 
        isOpen={staffModalOpen} 
        onClose={() => setStaffModalOpen(false)}
        title="Cấp tài khoản Staff"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <p className="text-xs text-slate-400">
            Staff sẽ nhận OTP qua email để tự thiết lập mật khẩu. Tài khoản chưa kích hoạt sẽ chưa thể đăng nhập.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Họ tên *</label>
            <input
              type="text"
              value={staffForm.name}
              onChange={(event) => setStaffForm({ ...staffForm, name: event.target.value })} 
              required
              maxLength={100}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Email *</label>
            <input
              type="email"
              value={staffForm.email}
              onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })}
              required
              autoComplete="email"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Số điện thoại (không bắt buộc)</label>
            <input
              type="tel"
              value={staffForm.phone}
              onChange={(event) => setStaffForm({ ...staffForm, phone: event.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#172033] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setStaffModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingStaff}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white"
            >
              {submittingStaff ? 'Đang cấp tài khoản...' : 'Cấp và gửi OTP'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
