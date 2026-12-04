import { useMemo, useState } from 'react';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import { useDebounce } from '../../hooks/useDebounce';
import { ALLOWED_NEXT_TX_STATUSES, TX_STATUS_BADGE } from '../../constants/admin';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AdminPageHeader from '../../components/admin/common/AdminPageHeader';
import AdminKpiStrip from '../../components/admin/common/AdminKpiStrip';
import AdminPagination from '../../components/admin/common/AdminPagination';
import AdminDateRangeFilter from '../../components/admin/common/AdminDateRangeFilter';
import TransactionDetailModal from '../../components/admin/transactions/TransactionDetailModal';
import TransactionStatusModal from '../../components/admin/transactions/TransactionStatusModal';
import { Eye, RefreshCw, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function AdminTransactionsPage() {
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);
  const [status, setStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [detailTx, setDetailTx] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [queryingId, setQueryingId] = useState(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'admin-transactions',
      { search: debouncedSearch, status, paymentMethod, dateFrom, dateTo, page },
    ],
    queryFn: () =>
      adminApi.getAllTransactions({
        search: debouncedSearch || undefined,
        status: status || undefined,
        paymentMethod: paymentMethod || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit: 15,
      }),
    placeholderData: keepPreviousData,
  });

  const transactions = data?.data || [];
  const totalPages = data?.totalPages || 1;
  const summary = useMemo(() => data?.summary || {}, [data?.summary]);

  const resetFilters = () => {
    setSearchInput('');
    setStatus('');
    setPaymentMethod('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const kpiItems = useMemo(
    () => [
      {
        label: 'Tổng thu (Success)',
        value: formatCurrency(summary.totalSuccessAmount || 0),
        valueColor: 'text-emerald-400',
        valueSizeClass: 'text-lg',
        borderClass: 'border-emerald-500/30',
        colSpanClass: 'col-span-2 sm:col-span-1',
      },
      {
        label: 'Thành công',
        value: summary.success || 0,
        valueColor: 'text-emerald-400',
        active: status === 'success',
        onClick: () => {
          setStatus((prev) => (prev === 'success' ? '' : 'success'));
          setPage(1);
        },
      },
      {
        label: 'Đang chờ',
        value: summary.pending || 0,
        valueColor: 'text-amber-400',
        active: status === 'pending',
        onClick: () => {
          setStatus((prev) => (prev === 'pending' ? '' : 'pending'));
          setPage(1);
        },
      },
      {
        label: 'Thất bại',
        value: summary.failed || 0,
        valueColor: 'text-rose-400',
        active: status === 'failed',
        onClick: () => {
          setStatus((prev) => (prev === 'failed' ? '' : 'failed'));
          setPage(1);
        },
      },
      {
        label: 'Hết hạn',
        value: summary.expired || 0,
        valueColor: 'text-admin-ink-soft',
        active: status === 'expired',
        onClick: () => {
          setStatus((prev) => (prev === 'expired' ? '' : 'expired'));
          setPage(1);
        },
      },
      {
        label: 'Đã hoàn tiền',
        value: summary.refunded || 0,
        valueColor: 'text-cyan-300',
        active: status === 'refunded',
        onClick: () => {
          setStatus((prev) => (prev === 'refunded' ? '' : 'refunded'));
          setPage(1);
        },
      },
    ],
    [summary, status]
  );

  const openEditModal = (tx) => {
    const options = ALLOWED_NEXT_TX_STATUSES[tx.status] || [];
    if (options.length === 0) {
      toast.error('Giao dịch đã hoàn tiền là trạng thái cuối.');
      return;
    }
    setEditTarget(tx);
    setNextStatus(options[0].value);
    setAdminNote(tx.adminNote || '');
  };

  const handleSubmitStatusUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget || !nextStatus) return;

    setUpdatingStatus(true);
    try {
      const res = await adminApi.updateTransactionStatus(editTarget._id, {
        status: nextStatus,
        note: adminNote,
      });
      toast.success(res.message || 'Đã cập nhật trạng thái giao dịch.');
      setEditTarget(null);
      setAdminNote('');
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleQueryVnpay = async (tx) => {
    setQueryingId(tx._id);
    try {
      const res = await adminApi.queryVnpayTransaction(tx._id);
      if (res.synced) {
        toast.success(res.message);
        queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
        queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      } else {
        toast.success(res.message || 'Đã truy vấn VNPay QueryDR.');
      }
      if (res.data) {
        setDetailTx(res.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể đối soát QueryDR.');
    } finally {
      setQueryingId(null);
    }
  };

  const hasActiveFilters = Boolean(searchInput || status || paymentMethod || dateFrom || dateTo);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Giao dịch VNPay"
        subtitle="Tra cứu giao dịch, đối soát QueryDR và cập nhật trạng thái thanh toán."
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
              placeholder="Tìm mã GD, Ref VNPay, mã vé, khách hàng..."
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
            <option value="success">Success (Thành công)</option>
            <option value="pending">Pending (Đang chờ)</option>
            <option value="failed">Failed (Thất bại)</option>
            <option value="expired">Expired (Hết hạn)</option>
            <option value="refunded">Refunded (Hoàn tiền)</option>
          </select>

          <select
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
          >
            <option value="">Tất cả phương thức</option>
            <option value="vnpay">VNPay</option>
            <option value="points">Điểm / 0đ</option>
            <option value="cash">Tiền mặt</option>
            <option value="momo">MoMo</option>
            <option value="zalopay">ZaloPay</option>
          </select>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-admin-ink-muted">
              <strong className="text-admin-ink tabular-nums">{data?.totalItems || 0}</strong> GD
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
          label="Ngày tạo:"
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
        <LoadingSpinner text="Đang tải danh sách giao dịch..." />
      ) : transactions.length === 0 ? (
        <div className="bg-admin-surface border border-admin-border rounded-lg p-12 text-center text-admin-ink-muted text-sm">
          Không tìm thấy giao dịch phù hợp.
        </div>
      ) : (
        <div className="bg-admin-surface border border-admin-border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-admin-ink-soft">
              <thead>
                <tr className="border-b border-admin-border bg-admin-sidebar text-admin-ink-muted uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Mã GD</th>
                  <th className="py-3 px-4">Ref VNPay</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4">Đơn vé</th>
                  <th className="py-3 px-4">Số tiền</th>
                  <th className="py-3 px-4">Kênh</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {transactions.map((tx) => {
                  const hasTransitions = (ALLOWED_NEXT_TX_STATUSES[tx.status] || []).length > 0;
                  return (
                    <tr key={tx._id} className="hover:bg-admin-elevated/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-admin-ink">
                        {tx.transactionCode}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-admin-ink-soft block">
                          {tx.vnpayTxnRef || 'N/A'}
                        </span>
                        {(tx.vnpayTransactionNo || tx.vnpayBankCode) && (
                          <span className="text-[11px] text-admin-ink-muted block tabular-nums">
                            {tx.vnpayTransactionNo || '-'} • {tx.vnpayBankCode || '-'}
                            {tx.vnpayResponseCode ? ` (${tx.vnpayResponseCode})` : ''}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-medium text-admin-ink block">
                          {tx.userId?.name || 'Khách'}
                        </span>
                        <span className="text-[11px] text-admin-ink-muted">{tx.userId?.email}</span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-admin-ink block">
                          {tx.bookingId?.bookingCode || 'N/A'}
                        </span>
                        {tx.bookingId?.status && (
                          <span className="text-[11px] text-admin-ink-muted uppercase">
                            {tx.bookingId.status}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-semibold text-admin-ink tabular-nums">
                        {formatCurrency(tx.amount)}
                      </td>

                      <td className="py-3 px-4 uppercase font-medium text-admin-ink-soft">
                        {tx.paymentMethod}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            TX_STATUS_BADGE[tx.status] ||
                            'bg-admin-elevated text-admin-ink-soft border border-admin-border'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-admin-ink-muted whitespace-nowrap tabular-nums">
                        {formatDate(tx.paymentDate || tx.createdAt, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTx(tx)}
                            className="p-1.5 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-admin-ink-soft hover:text-admin-ink transition-colors"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {tx.paymentMethod === 'vnpay' && tx.vnpayTxnRef && (
                            <button
                              type="button"
                              disabled={queryingId === tx._id}
                              onClick={() => handleQueryVnpay(tx)}
                              className="p-1.5 rounded-md bg-admin-elevated border border-admin-border hover:bg-emerald-950/60 text-emerald-400 disabled:opacity-50 transition-colors"
                              title="Đối soát QueryDR"
                            >
                              <ShieldCheck
                                className={`w-3.5 h-3.5 ${queryingId === tx._id ? 'animate-spin' : ''}`}
                              />
                            </button>
                          )}

                          {hasTransitions && (
                            <button
                              type="button"
                              onClick={() => openEditModal(tx)}
                              className="p-1.5 rounded-md bg-admin-elevated border border-admin-border hover:bg-amber-950/60 text-amber-400 transition-colors"
                              title="Cập nhật trạng thái"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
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

      <TransactionDetailModal
        transaction={detailTx}
        queryingId={queryingId}
        onQueryVnpay={handleQueryVnpay}
        onClose={() => setDetailTx(null)}
      />

      <TransactionStatusModal
        transaction={editTarget}
        nextStatus={nextStatus}
        onNextStatusChange={setNextStatus}
        adminNote={adminNote}
        onAdminNoteChange={setAdminNote}
        submitting={updatingStatus}
        onClose={() => setEditTarget(null)}
        onSubmit={handleSubmitStatusUpdate}
      />
    </div>
  );
}
