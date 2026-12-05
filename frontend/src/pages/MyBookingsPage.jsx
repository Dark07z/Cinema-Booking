import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authApi } from '../api/auth';
import TicketCard from '../components/booking/TicketCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Ticket, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function MyBookingsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['my-bookings', { status, page }],
    queryFn: () =>
      authApi.getMyBookings({
        status: status || undefined,
        page,
        limit: 6,
      }),
  });

  const bookings = data?.data || [];
  const totalPages = data?.totalPages || 1;

  const statuses = [
    { label: 'Tất cả vé', value: '' },
    { label: 'Đã thanh toán', value: 'confirmed' },
    { label: 'Chờ thanh toán', value: 'pending' },
    { label: 'Đã hủy', value: 'cancelled' },
    { label: 'Hết hạn', value: 'expired' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-ink tracking-tight flex items-center gap-3">
            <Ticket className="w-8 h-8 text-brand-hover" />
            <span>Vé Xem Phim Của Tôi</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Tra cứu toàn bộ lịch sử vé điện tử đã đặt tại Trung tâm Chiếu phim PTIT.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="self-start sm:self-auto px-4 py-2 rounded-xl text-xs font-semibold bg-surface border border-border-strong hover:border-slate-500 text-ink transition-colors flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>{isFetching ? 'Đang làm mới...' : 'Làm mới'}</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none border-b border-border-subtle">
        {statuses.map((s) => (
          <button
            key={s.value}
            onClick={() => {
              setStatus(s.value);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
              status === s.value
                ? 'bg-brand text-ink shadow-md shadow-brand/30'
                : 'bg-surface text-ink-muted hover:text-ink hover:bg-elevated-hover'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <LoadingSpinner text="Đang tải danh sách vé..." />
      ) : bookings.length === 0 ? (
        <div className="text-center py-20 bg-surface/40 rounded-3xl border border-border-subtle space-y-4">
          <Ticket className="w-12 h-12 text-slate-600 mx-auto" />
          <div>
            <p className="text-ink-soft font-semibold text-base">
              Bạn chưa có đơn đặt vé nào ở mục này.
            </p>
            <p className="text-xs text-ink-muted mt-1">
              Hãy chọn ngay một bộ phim hấp dẫn để trải nghiệm tại rạp chiếu!
            </p>
          </div>
          <Link
            to="/movies"
            className="inline-flex px-6 py-2.5 rounded-xl font-bold text-xs bg-brand hover:bg-brand-hover text-ink shadow-lg shadow-brand/25 transition-all"
          >
            Xem Phim Đang Chiếu
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map((booking) => (
            <TicketCard key={booking._id} booking={booking} />
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-8">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-surface border border-border-subtle disabled:opacity-40 hover:bg-elevated-hover text-ink transition-colors"
              >
                Trang trước
              </button>
              <span className="text-xs text-ink-muted px-3">
                Trang <span className="font-bold text-ink">{page}</span> / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-surface border border-border-subtle disabled:opacity-40 hover:bg-elevated-hover text-ink transition-colors"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
