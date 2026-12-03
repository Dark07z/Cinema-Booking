import Modal from '../../common/Modal';
import { formatCurrency } from '../../../utils/formatters';
import { ALLOWED_NEXT_TX_STATUSES } from '../../../constants/admin';

export default function TransactionStatusModal({
  transaction,
  nextStatus,
  onNextStatusChange,
  adminNote,
  onAdminNoteChange,
  submitting,
  onClose,
  onSubmit,
}) {
  const options = ALLOWED_NEXT_TX_STATUSES[transaction?.status] || [];

  return (
    <Modal
      isOpen={!!transaction}
      onClose={() => !submitting && onClose()}
      title={`Cập nhật trạng thái — ${transaction?.transactionCode || ''}`}
      maxWidth="max-w-lg"
    >
      {transaction && (
        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-lg bg-admin-surface border border-admin-border space-y-1">
            <p className="text-admin-ink-soft">
              Hiện tại: <strong className="uppercase text-admin-ink">{transaction.status}</strong> •{' '}
              <strong className="text-admin-ink tabular-nums">
                {formatCurrency(transaction.amount)}
              </strong>
            </p>
            <p className="text-admin-ink-muted">
              Hệ thống sẽ đồng bộ trạng thái đơn vé ({transaction.bookingId?.bookingCode}), ghế ngồi và điểm tích lũy.
            </p>
          </div>

          <div>
            <label className="block text-admin-ink-soft font-medium mb-1.5">
              Trạng thái mới
            </label>
            <select
              value={nextStatus}
              onChange={(e) => onNextStatusChange(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            >
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-admin-ink-soft font-medium mb-1.5">
              Ghi chú đối soát (bắt buộc)
            </label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => onAdminNoteChange(e.target.value)}
              required
              placeholder="Nhập ghi chú đối soát sao kê / hoàn tiền..."
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-admin-ink-soft font-medium transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-admin-accent hover:bg-admin-accent-hover disabled:opacity-50 text-white font-semibold transition-colors"
            >
              {submitting ? 'Đang cập nhật...' : 'Xác nhận'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
