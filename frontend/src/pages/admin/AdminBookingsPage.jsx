import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Filter, Ticket, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { bookingApi } from '../../api/bookings';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import TicketCard from '../../components/booking/TicketCard';
import { formatCurrency, formatDate } from '../../utils/formatters';

const STATUS_OPTIONS = [
  { value: '', label: 'Tất Cả Trạng Thái' },
  { value: 'confirmed', label: 'Đã Thanh Toán (Confirmed)' },
  { value: 'pending', label: 'Chờ Thanh Toán (Pending)' },
  { value: 'cancelled', label: 'Đã Hủy (Cancelled)' },
  { value: 'expired', label: 'Hết Hạn (Expired)' },
];

const getStatusBadge = (status) => {
  switch (status) {
    case 'confirmed':
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-success border border-emerald-500/30">
          ĐÃ THANH TOÁN
        </span>
      );
    case 'pending':
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-warning border border-amber-500/30">
          CHỜ THANH TOÁN
        </span>
      );
    case 'cancelled':
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
          ĐÃ HỦY
        </span>
      );
    default:
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-500/20 text-ink-muted border border-slate-500/30">
          HẾT HẠN
        </span>
      );
  }
};

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-bookings', statusFilter, page],
    queryFn: () =>
      bookingApi.getBookings({
        status: statusFilter || undefined,
        page,
        limit: 15,
      }),
    placeholderData: (previousData) => previousData,
  });

  const bookings = data?.data || [];
  const totalPages = data?.totalPages || 1;
  const totalItems = data?.totalItems ?? bookings.length;

  const handleDelete = async (id, code) => {
    if (!window.confirm(`Xóa vĩnh viễn đơn đặt vé ${code}? Hành động này không thể hoàn tác.`)) {
      return;
    }
    try {
      await bookingApi.deleteBooking(id);
      toast.success(`Đã xóa đơn vé ${code}`);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi xóa đơn vé');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2.5">
            <Ticket className="w-6 h-6 text-brand-ink" />
            <span>Quản Lý Đặt Vé (Bookings)</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Theo dõi tất cả đơn đặt vé, kiểm tra mã QR hoặc xử lý đơn lỗi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex items-center">
            <Filter className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="pl-9 pr-4 py-2 rounded-xl bg-elevated border border-border-strong text-sm text-ink focus:outline-none focus:border-brand cursor-pointer"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-xl">
        {isLoading ? (
          <div className="p-16">
            <LoadingSpinner text="Đang tải danh sách đơn đặt vé..." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-elevated/90 text-xs font-bold text-ink-muted uppercase tracking-wider border-b border-border-subtle">
                  <th className="py-3.5 px-4">Mã Vé</th>
                  <th className="py-3.5 px-4">Khách Hàng</th>
                  <th className="py-3.5 px-4">Phim / Suất Chiếu</th>
                  <th className="py-3.5 px-4">Ghế</th>
                  <th className="py-3.5 px-4 text-right">Tổng Tiền</th>
                  <th className="py-3.5 px-4 text-center">Trạng Thái</th>
                  <th className="py-3.5 px-4">Ngày Tạo</th>
                  <th className="py-3.5 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/70 text-sm">
                {bookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-elevated/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-ink">{booking.bookingCode}</span>
                      {booking.checkIn?.isDone && (
                        <span className="block text-[10px] text-success font-bold mt-0.5">
                          ĐÃ VÀO RẠP
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-ink">
                        {booking.userId?.name || 'Khách vãng lai'}
                      </p>
                      <p className="text-xs text-ink-muted">{booking.userId?.email}</p>
                    </td>
                    <td className="py-3.5 px-4 max-w-[240px]">
                      <p className="font-medium text-ink truncate">
                        {booking.showtimeId?.movieId?.title || '---'}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {booking.showtimeId?.studioId?.name} • {booking.showtimeId?.startTime}{' '}
                        {formatDate(booking.showtimeId?.date)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs text-ink-soft">
                        {booking.seats?.map((s) => s.code).join(', ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-amber-300">
                      {formatCurrency(booking.totalPrice)}
                    </td>
                    <td className="py-3.5 px-4 text-center">{getStatusBadge(booking.status)}</td>
                    <td className="py-3.5 px-4 text-xs text-ink-muted">
                      {formatDate(booking.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(booking)}
                          title="Xem vé & QR"
                          className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated-hover transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(booking._id, booking.bookingCode)}
                          title="Xóa đơn vé"
                          className="p-2 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {bookings.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-16 text-center text-ink-muted">
                      Không có đơn đặt vé nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-border-subtle flex items-center justify-between text-xs text-ink-muted">
            <span>
              Trang {page} / {totalPages} ({totalItems} đơn)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg bg-elevated hover:bg-elevated-hover border border-border-strong disabled:opacity-40 text-ink transition-colors"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg bg-elevated hover:bg-elevated-hover border border-border-strong disabled:opacity-40 text-ink transition-colors"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        title={`Chi tiết vé ${selectedBooking?.bookingCode || ''}`}
        maxWidth="max-w-xl"
      >
        {selectedBooking && <TicketCard booking={selectedBooking} />}
      </Modal>
    </div>
  );
}
