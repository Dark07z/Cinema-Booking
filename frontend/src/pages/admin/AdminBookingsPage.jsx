import { useMemo, useState } from 'react';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { bookingApi } from '../../api/bookings';
import { useDebounce } from '../../hooks/useDebounce';
import { BOOKING_STATUS_META } from '../../constants/admin';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AdminPageHeader from '../../components/admin/common/AdminPageHeader';
import AdminKpiStrip from '../../components/admin/common/AdminKpiStrip';
import AdminPagination from '../../components/admin/common/AdminPagination';
import AdminDateRangeFilter from '../../components/admin/common/AdminDateRangeFilter';
import BookingDetailModal from '../../components/admin/bookings/BookingDetailModal';
import AdminCancelBookingModal from '../../components/admin/bookings/AdminCancelBookingModal';
import { AlertTriangle, Ban, Eye, RefreshCw, Search, Trash2 } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);
  const [status, setStatus] = useState('');
  const [checkInStatus, setCheckInStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin-bookings', { search: debouncedSearch, status, checkInStatus, dateFrom, dateTo, page }],
    queryFn: () =>
      bookingApi.getBookings({
        search: debouncedSearch || undefined,
        status: status || undefined,
        checkInStatus: checkInStatus || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit: 15,
      }),
    placeholderData: keepPreviousData,
  });

  const bookings = data?.data || [];
  const totalPages = data?.totalPages || 1;
  const summary = useMemo(() => data?.summary || {}, [data?.summary]);

  const resetFilters = () => {
    setSearchInput('');
    setStatus('');
    setCheckInStatus('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const kpiItems = useMemo(
    () => [
      {
        label: 'Tổng đơn',
        value: summary.total || 0,
        valueColor: 'text-admin-ink',
        active: !status && !checkInStatus,
        onClick: () => {
          setStatus('');
          setCheckInStatus('');
          setPage(1);
        },
      },
      {
        label: 'Đã thanh toán',
        value: summary.confirmed || 0,
        valueColor: 'text-emerald-400',
        active: status === 'confirmed' && !checkInStatus,
        onClick: () => {
          setStatus('confirmed');
          setCheckInStatus('');
          setPage(1);
        },
      },
      {
        label: 'Đang giữ chỗ',
        value: summary.pending || 0,
        valueColor: 'text-amber-400',
        active: status === 'pending',
        onClick: () => {
          setStatus('pending');
          setCheckInStatus('');
          setPage(1);
        },
      },
      {
        label: 'Đã check-in',
        value: summary.checkedIn || 0,
        valueColor: 'text-sky-400',
        active: checkInStatus === 'checked_in',
        onClick: () => {
          setStatus('confirmed');
          setCheckInStatus('checked_in');
          setPage(1);
        },
      },
      {
        label: 'Hủy / Hết hạn',
        value: (summary.cancelled || 0) + (summary.expired || 0),
        valueColor: 'text-admin-ink-soft',
        active: status === 'cancelled',
        onClick: () => {
          setStatus('cancelled');
          setCheckInStatus('');
          setPage(1);
        },
      },
      {
        label: 'Overbooked',
        value: summary.overbooked || 0,
        valueColor: summary.overbooked > 0 ? 'text-orange-400' : 'text-admin-ink-muted',
        active: status === 'overbooked',
        onClick: () => {
          setStatus('overbooked');
          setCheckInStatus('');
          setPage(1);
        },
      },
    ],
    [summary, status, checkInStatus]
  );

  const handleDelete = async (id, code) => {
    if (!window.confirm(`Xóa đơn đặt vé "${code}" khỏi cơ sở dữ liệu?`)) return;
    try {
      await bookingApi.deleteBooking(id);
      toast.success('Đã xóa đơn đặt vé.');
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa đơn đặt vé.');
    }
  };

  const openCancelModal = (booking) => {
    setCancelTarget(booking);
    setCancelReason(
      booking.status === 'overbooked'
        ? 'Hoàn tiền do đơn thanh toán sau khi hết hạn giữ ghế'
        : booking.status === 'confirmed'
        ? 'Hủy vé & hoàn tiền theo yêu cầu hỗ trợ'
        : 'Admin hủy đơn giữ chỗ'
    );
  };

  const handleConfirmAdminCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget?._id) return;

    setCancelling(true);
    try {
      const res = await bookingApi.adminCancelBooking(cancelTarget._id, cancelReason);
      toast.success(res.message || 'Đã hủy đơn đặt vé.');
      setCancelTarget(null);
      setCancelReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể hủy đơn đặt vé.');
    } finally {
      setCancelling(false);
    }
  };

  const hasActiveFilters = Boolean(searchInput || status || checkInStatus || dateFrom || dateTo);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Quản lý đặt vé"
        subtitle="Tra cứu đơn vé, trạng thái check-in và hủy/hoàn vé."
        actions={
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1.5 rounded-md text-xs font-medium bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-admin-ink flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        }
      />

      {summary.overbooked > 0 && (
        <div className="p-4 rounded-lg bg-orange-950/35 border border-orange-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-orange-200">
                Có {summary.overbooked} đơn bị trùng ghế (Overbooked) cần xử lý hoàn tiền.
              </p>
              <p className="text-orange-300/80 mt-0.5">
                Khách thanh toán sau khi hết thời gian giữ ghế và ghế đã thuộc đơn khác.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatus('overbooked');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-orange-500 hover:bg-orange-400 text-slate-950 shrink-0 self-start sm:self-auto"
          >
            Lọc đơn lỗi
          </button>
        </div>
      )}

      <AdminKpiStrip items={kpiItems} />

      <div className="bg-admin-surface border border-admin-border rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-admin-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã vé, tên/email/SĐT khách, tên phim..."
              className="w-full pl-9 pr-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink placeholder-admin-ink-muted focus:outline-none focus:border-admin-accent"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="confirmed">Đã thanh toán</option>
            <option value="pending">Đang giữ chỗ</option>
            <option value="overbooked">Trùng ghế (Overbooked)</option>
            <option value="cancelled">Đã hủy</option>
            <option value="expired">Hết hạn</option>
          </select>

          <select
            value={checkInStatus}
            onChange={(e) => {
              setCheckInStatus(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
          >
            <option value="">Tất cả check-in</option>
            <option value="checked_in">Đã vào rạp</option>
            <option value="not_checked_in">Chưa soát vé</option>
          </select>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-admin-ink-muted">
              <strong className="text-admin-ink tabular-nums">{data?.totalItems || 0}</strong> đơn
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-admin-ink-soft"
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        <AdminDateRangeFilter
          label="Ngày đặt:"
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFromChange={(v) => {
            setDateFrom(v);
            setPage(1);
          }}
          onDateToChange={(v) => {
            setDateTo(v);
            setPage(1);
          }}
        />
      </div>

      {isLoading ? (
        <LoadingSpinner text="Đang tải danh sách đặt vé..." />
      ) : bookings.length === 0 ? (
        <div className="bg-admin-surface border border-admin-border rounded-lg p-12 text-center text-admin-ink-muted text-sm">
          Không tìm thấy đơn đặt vé phù hợp.
        </div>
      ) : (
        <div className="bg-admin-surface border border-admin-border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-admin-ink-soft">
              <thead>
                <tr className="border-b border-admin-border bg-admin-sidebar text-admin-ink-muted uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Mã vé</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4">Phim / Suất chiếu</th>
                  <th className="py-3 px-4">Ghế &amp; F&amp;B</th>
                  <th className="py-3 px-4">Thanh toán</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ngày tạo</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {bookings.map((b) => {
                  const statusMeta = BOOKING_STATUS_META[b.status] || {
                    label: b.status,
                    badge: 'bg-admin-elevated text-admin-ink-soft border border-admin-border',
                  };
                  const tx = b.latestTransaction;
                  const canAdminCancel =
                    !b.checkIn?.isDone && ['pending', 'confirmed', 'overbooked'].includes(b.status);
                  const canHardDelete =
                    b.status !== 'confirmed' && !['success', 'refunded'].includes(tx?.status);
                  const fnbCount = (b.concessions || []).reduce((sum, c) => sum + (c.quantity || 0), 0);

                  return (
                    <tr key={b._id} className="hover:bg-admin-elevated/50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-admin-ink block">
                          {b.bookingCode}
                        </span>
                        {b.checkIn?.isDone && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px]">
                            Đã check-in
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-medium text-admin-ink block">
                          {b.userId?.name || 'Khách vãng lai'}
                        </span>
                        <span className="text-[11px] text-admin-ink-muted block">
                          {b.userId?.email}
                        </span>
                      </td>

                      <td className="py-3 px-4 max-w-[210px]">
                        <span className="font-medium text-admin-ink block truncate">
                          {b.showtimeId?.movieId?.title || '---'}
                        </span>
                        <span className="text-[11px] text-admin-ink-muted block truncate tabular-nums">
                          {b.showtimeId?.bioskopId?.name} • {b.showtimeId?.startTime}{' '}
                          {formatDate(b.showtimeId?.date)}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono font-medium text-admin-ink block">
                          {b.seats?.map((s) => s.code).join(', ')}
                        </span>
                        {fnbCount > 0 && (
                          <span className="text-[11px] text-admin-ink-muted block mt-0.5">
                            +{fnbCount} món F&amp;B
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 tabular-nums">
                        <span className="font-semibold text-admin-ink block">
                          {formatCurrency(b.totalPrice)}
                        </span>
                        {tx && (
                          <span className="text-[11px] text-admin-ink-muted uppercase block mt-0.5">
                            {tx.paymentMethod} • {tx.status}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${statusMeta.badge}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-admin-ink-muted whitespace-nowrap tabular-nums">
                        {formatDate(b.createdAt, { hour: '2-digit', minute: '2-digit' })}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="p-1.5 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-admin-ink-soft hover:text-admin-ink transition-colors"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canAdminCancel && (
                            <button
                              type="button"
                              onClick={() => openCancelModal(b)}
                              className="p-1.5 rounded-md bg-admin-elevated border border-admin-border hover:bg-amber-950/60 text-amber-400 transition-colors"
                              title={b.status === 'pending' ? 'Hủy giữ chỗ' : 'Hủy & hoàn vé'}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canHardDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(b._id, b.bookingCode)}
                              className="p-1.5 rounded-md bg-admin-elevated border border-admin-border hover:bg-rose-950/60 text-rose-400 transition-colors"
                              title="Xóa đơn"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AdminPagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <BookingDetailModal booking={selectedBooking} onClose={() => setSelectedBooking(null)} />

      <AdminCancelBookingModal
        booking={cancelTarget}
        reason={cancelReason}
        onReasonChange={setCancelReason}
        submitting={cancelling}
        onClose={() => setCancelTarget(null)}
        onSubmit={handleConfirmAdminCancel}
      />
    </div>
  );
}
