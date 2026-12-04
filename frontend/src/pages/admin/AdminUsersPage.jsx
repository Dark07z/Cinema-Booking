import  { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query'; 
import { adminApi } from '../../api/admin'; 
import LoadingSpinner from '../../components/common/LoadingSpinner'; 
import Modal from '../../components/common/Modal'; 
import AdminPageHeader from '../../components/admin/common/AdminPageHeader';
import AdminPagination from '../../components/admin/common/AdminPagination';
import {
  Search,
  Award,
  Trash2,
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
        return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      case 'gold':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'silver':
        return 'bg-admin-elevated text-admin-ink-soft border-admin-border';
      default:
        return 'bg-admin-elevated text-admin-ink-soft border-admin-border';
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={activeTab === 'staff' ? 'Quản lý nhân viên' : 'Quản lý người dùng & hội viên'}
        subtitle={
          activeTab === 'staff'
            ? 'Quản lý tài khoản nhân viên và trạng thái kích hoạt.'
            : 'Tra cứu khách hàng, hạng thành viên và điều chỉnh điểm thưởng.'
        }
        actions={
          activeTab === 'staff' && (
            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-admin-accent hover:bg-admin-accent-hover text-white flex items-center gap-1.5 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Cấp tài khoản Staff</span>
            </button>
          )
        }
      />

      <div className="flex gap-2 border-b border-admin-border">
        <button
          type="button"
          onClick={() => {
            setActiveTab('users');
            setPage(1);
          }}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'users'
              ? 'border-admin-accent text-admin-ink'
              : 'border-transparent text-admin-ink-muted hover:text-admin-ink'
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
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'staff'
              ? 'border-admin-accent text-admin-ink'
              : 'border-transparent text-admin-ink-muted hover:text-admin-ink'
          }`}
        >
          Nhân viên
        </button>
      </div>

      <div className="bg-admin-surface border border-admin-border rounded-lg p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className={`grid grid-cols-1 ${activeTab === 'users' ? 'sm:grid-cols-2' : ''} gap-3 w-full lg:w-auto`}>
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-admin-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tên, email, số điện thoại..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink placeholder-admin-ink-muted focus:outline-none focus:border-admin-accent"
            />
          </div>

          {activeTab === 'users' && (
            <select
              value={tier}
              onChange={(e) => {
                setTier(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            >
              <option value="">-- Tất cả hạng thẻ --</option>
              <option value="member">Hạng Tiêu Chuẩn (Member)</option>
              <option value="silver">Hạng Bạc (Silver)</option>
              <option value="gold">Hạng Vàng (Gold)</option>
              <option value="platinum">Hạng Bạch Kim (Platinum)</option>
            </select>
          )}
        </div>

        <span className="text-xs text-admin-ink-muted">
          Tổng số {activeTab === 'staff' ? 'nhân viên' : 'người dùng'}:{' '}
          <strong className="text-admin-ink tabular-nums">{data?.totalItems || 0}</strong>
        </span>
      </div>

      {/* Users Table */}
      {isLoading ? (
        <LoadingSpinner text={activeTab === 'staff' ? 'Đang tải danh sách nhân viên...' : 'Đang tải danh sách người dùng...'} />
      ) : isError ? (
        <div className="p-6 rounded-lg bg-admin-surface border border-admin-border text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <h3 className="text-sm font-semibold text-admin-ink">
            Không thể tải danh sách {activeTab === 'staff' ? 'nhân viên' : 'người dùng'}
          </h3>
          <p className="text-xs text-admin-ink-muted">
            {error?.response?.data?.message || 'Lỗi kết nối máy chủ hoặc bạn chưa được cấp quyền Quản trị viên.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-admin-accent hover:bg-admin-accent-hover text-white transition-colors"
          >
            Thử lại
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="bg-admin-surface border border-admin-border rounded-lg p-12 text-center text-admin-ink-muted text-sm">
          {activeTab === 'staff'
            ? 'Chưa có nhân viên nào phù hợp với tìm kiếm.'
            : 'Không tìm thấy người dùng nào phù hợp với bộ lọc.'}
        </div>
      ) : (
        <>
          <div className="bg-admin-surface border border-admin-border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-admin-ink-soft">
              <thead>
                <tr className="border-b border-admin-border bg-admin-sidebar text-admin-ink-muted uppercase text-[10px] tracking-wider">
                  {activeTab === 'staff' ? (
                    <>
                      <th className="py-3 px-4">Nhân viên</th>
                      <th className="py-3 px-4">Số điện thoại</th>
                      <th className="py-3 px-4">Vai trò</th>
                      <th className="py-3 px-4">Ngày tham gia</th>
                    </>
                  ) : (
                    <>
                      <th className="py-3 px-4">Người dùng</th>
                      <th className="py-3 px-4">Số điện thoại</th>
                      <th className="py-3 px-4">Hạng thẻ</th>
                      <th className="py-3 px-4">Điểm tích lũy</th>
                      <th className="py-3 px-4">Tổng chi tiêu</th>
                      <th className="py-3 px-4">Ngày tham gia</th>
                    </>
                  )}
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border font-medium">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-admin-elevated/50 transition-colors">
                    {activeTab === 'staff' ? (
                      <>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-md bg-admin-elevated border border-admin-border flex items-center justify-center font-semibold text-admin-ink text-xs shrink-0">
                              {u.name?.charAt(0)?.toUpperCase() || 'S'}
                            </div>
                            <div>
                              <span className="font-medium text-admin-ink block">{u.name}</span>
                              <span className="text-[11px] text-admin-ink-muted">{u.email}</span>
                              {u.status === 'inactive' && (
                                <span className="mt-1 inline-block rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
                                  CHƯA KÍCH HOẠT
                                </span>
                              )}
                              {u.isLocked && (
                                <span className="mt-1 inline-block rounded border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300">
                                  ĐÃ KHÓA
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-admin-ink-soft">
                          {u.phone || 'Chưa cập nhật'}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-block px-2 py-0.5 rounded border text-[10px] font-semibold uppercase bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
                            Staff
                          </span>
                        </td>
                        <td className="py-3 px-4 text-admin-ink-muted text-[11px] tabular-nums">
                          {formatDate(u.createdAt)}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-md bg-admin-elevated border border-admin-border flex items-center justify-center font-semibold text-admin-ink text-xs shrink-0">
                              {u.name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <div>
                              <span className="font-medium text-admin-ink block">{u.name}</span>
                              <span className="text-[11px] text-admin-ink-muted">{u.email}</span>
                              {u.isLocked && (
                                <span className="mt-1 inline-block rounded border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300">
                                  ĐÃ KHÓA
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-admin-ink-soft">
                          {u.phone || 'Chưa cập nhật'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider border ${getTierBadge(
                              u.membershipTier
                            )}`}
                          >
                            {u.membershipTier || 'member'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-amber-400 tabular-nums">
                          {u.loyaltyPoints || 0} pts
                        </td>
                        <td className="py-3 px-4 font-semibold text-admin-ink tabular-nums">
                          {formatCurrency(u.totalSpent || 0)}
                        </td>
                        <td className="py-3 px-4 text-admin-ink-muted text-[11px] tabular-nums">
                          {formatDate(u.createdAt)}
                        </td>
                      </>
                    )}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {activeTab === 'staff' && u.status === 'inactive' && (
                          <button
                            type="button"
                            onClick={() => handleResendStaffActivation(u._id)}
                            title="Gửi lại mã kích hoạt"
                            className="p-1.5 rounded-md bg-admin-elevated border border-admin-border text-emerald-400 hover:border-admin-border-strong transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {activeTab === 'users' && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditPoints(u)}
                            title="Điều chỉnh điểm thưởng & hạng"
                            className="p-1.5 rounded-md bg-admin-elevated border border-admin-border text-amber-400 hover:border-admin-border-strong transition-colors"
                          >
                            <Award className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleUserLock(u)}
                          title={u.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                          className={`p-1.5 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong transition-colors ${
                            u.isLocked ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {u.isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u._id, u.name)}
                          title={activeTab === 'staff' ? 'Xóa nhân viên' : 'Xóa tài khoản'}
                          className="p-1.5 rounded-md bg-admin-elevated border border-admin-border text-rose-400 hover:border-admin-border-strong transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </div>
          <AdminPagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {/* Modal Edit Points & Tier */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Điều chỉnh điểm hội viên: ${selectedUser?.name || ''}`}
        maxWidth="max-w-md"
        variant="admin"
      >
        <form onSubmit={handleSubmitPoints} className="space-y-4 text-xs">
          <div>
            <label className="block text-admin-ink-soft font-medium mb-1.5">
              Số điểm tích lũy (Loyalty Points)
            </label>
            <input
              type="number"
              min="0"
              value={pointsForm.loyaltyPoints}
              onChange={(e) =>
                setPointsForm({ ...pointsForm, loyaltyPoints: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            />
            <p className="text-[11px] text-admin-ink-muted mt-1">
              * Điểm thưởng này dùng để quy đổi vé xem phim và bắp nước miễn phí.
            </p>
          </div>

          <div>
            <label className="block text-admin-ink-soft font-medium mb-1.5">
              Hạng thành viên PTIT
            </label>
            <select
              value={pointsForm.membershipTier}
              onChange={(e) =>
                setPointsForm({ ...pointsForm, membershipTier: e.target.value })
              }
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            >
              <option value="member">Thành viên Tiêu Chuẩn (Member)</option>
              <option value="silver">Hội viên Bạc (Silver)</option>
              <option value="gold">Hội viên Vàng (Gold)</option>
              <option value="platinum">Hội viên Bạch Kim (Platinum)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-admin-border">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-admin-elevated border border-admin-border text-admin-ink-soft hover:border-admin-border-strong transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submittingPoints}
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-admin-accent hover:bg-admin-accent-hover disabled:opacity-50 text-white transition-colors"
            >
              {submittingPoints ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title="Cấp tài khoản Staff"
        maxWidth="max-w-md"
        variant="admin"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4 text-xs">
          <p className="text-admin-ink-muted">
            Staff sẽ nhận OTP qua email để tự thiết lập mật khẩu. Tài khoản chưa kích hoạt sẽ chưa thể đăng nhập.
          </p>
          <div>
            <label className="block text-admin-ink-soft font-medium mb-1.5">Họ tên *</label>
            <input
              type="text"
              value={staffForm.name}
              onChange={(event) => setStaffForm({ ...staffForm, name: event.target.value })}
              required
              maxLength={100}
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-admin-ink-soft mb-1.5">Email *</label>
            <input
              type="email"
              value={staffForm.email}
              onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })}
              required
              autoComplete="email"
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-admin-ink-soft mb-1.5">Số điện thoại (không bắt buộc)</label>
            <input
              type="tel"
              value={staffForm.phone}
              onChange={(event) => setStaffForm({ ...staffForm, phone: event.target.value })}
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-admin-border">
            <button
              type="button"
              onClick={() => setStaffModalOpen(false)}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-admin-elevated border border-admin-border text-admin-ink-soft hover:border-admin-border-strong transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingStaff}
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-admin-accent hover:bg-admin-accent-hover disabled:opacity-50 text-white transition-colors"
            >
              {submittingStaff ? 'Đang cấp tài khoản...' : 'Cấp và gửi OTP'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
