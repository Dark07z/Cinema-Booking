import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { transactionApi } from '../../api/transactions';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/formatters';

const getStatusBadge = (status) => {
  switch (status) {
    case 'success':
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-success border border-emerald-500/30">
          THÀNH CÔNG
        </span>
      );
    case 'pending':
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-warning border border-amber-500/30">
          CHỜ XỬ LÝ
        </span>
      );
    case 'failed':
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
          THẤT BẠI
        </span>
      );
    case 'refunded':
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30">
          ĐÃ HOÀN TIỀN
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

export default function AdminTransactionsPage() {
  const queryClient = useQueryClient();
  const [updatingId, setUpdatingId] = useState(null);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-transactions'],
    queryFn: () => transactionApi.getAllTransactions({ limit: 50 }),
  });

  const transactions = data?.data || [];

  const handleUpdateStatus = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      await transactionApi.updateTransactionStatus(id, newStatus);
      toast.success(`Đã cập nhật trạng thái giao dịch -> ${newStatus}`);
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật trạng thái');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2.5">
            <CreditCard className="w-6 h-6 text-info" />
            <span>Lịch Sử Giao Dịch VNPay (Transactions)</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Đối soát giao dịch cổng thanh toán VNPay. Thay đổi trạng thái sẽ tự động đồng bộ lại đơn vé.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-xl bg-elevated hover:bg-elevated-hover border border-border-strong text-xs font-bold text-ink flex items-center gap-2 self-start transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-xl">
        {isLoading ? (
          <div className="p-16">
            <LoadingSpinner text="Đang tải lịch sử giao dịch VNPay..." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-elevated/90 text-xs font-bold text-ink-muted uppercase tracking-wider border-b border-border-subtle">
                  <th className="py-3.5 px-4">Mã GD</th>
                  <th className="py-3.5 px-4">Khách Hàng</th>
                  <th className="py-3.5 px-4">Mã Vé</th>
                  <th className="py-3.5 px-4 text-right">Số Tiền</th>
                  <th className="py-3.5 px-4">Phương Thức</th>
                  <th className="py-3.5 px-4 text-center">Trạng Thái</th>
                  <th className="py-3.5 px-4">Thời Gian</th>
                  <th className="py-3.5 px-4 text-right">Thay Đổi Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/70 text-sm">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-elevated/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-ink">{tx.transactionCode}</span>
                      {tx.vnpayTxnRef && (
                        <span className="block text-[11px] text-ink-muted font-mono mt-0.5">
                          VNPAY: {tx.vnpayTxnRef}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-ink">{tx.userId?.name || 'Khách'}</p>
                      <p className="text-xs text-ink-muted">{tx.userId?.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-info">
                        {tx.bookingId?.bookingCode || '---'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-amber-300">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-elevated border border-border-strong text-[11px] font-bold uppercase text-ink-soft">
                        {tx.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">{getStatusBadge(tx.status)}</td>
                    <td className="py-3.5 px-4 text-xs text-ink-muted">
                      {formatDate(tx.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <select
                        value={tx.status}
                        disabled={updatingId === tx._id}
                        onChange={(e) => handleUpdateStatus(tx._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-elevated border border-border-strong text-xs font-medium text-ink focus:outline-none focus:border-info cursor-pointer disabled:opacity-50"
                      >
                        <option value="pending">pending (Chờ)</option>
                        <option value="success">success (Thành công)</option>
                        <option value="failed">failed (Thất bại)</option>
                        <option value="refunded">refunded (Hoàn tiền)</option>
                        <option value="expired">expired (Hết hạn)</option>
                      </select>
                    </td>
                  </tr>
                ))}

                {transactions.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-16 text-center text-ink-muted">
                      Chưa có giao dịch nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
