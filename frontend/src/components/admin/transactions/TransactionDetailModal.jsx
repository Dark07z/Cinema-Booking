import Modal from '../../common/Modal';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { TX_STATUS_BADGE, VNPAY_CODE_DESC } from '../../../constants/admin';

export default function TransactionDetailModal({
  transaction,
  queryingId,
  onQueryVnpay,
  onClose,
}) {
  return (
    <Modal
      isOpen={!!transaction}
      onClose={onClose}
      title={`Chi tiết giao dịch — ${transaction?.transactionCode || ''}`}
      maxWidth="max-w-2xl"
    >
      {transaction && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-lg bg-admin-surface border border-admin-border">
            <div>
              <span className="text-admin-ink-muted block">Trạng thái:</span>
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                  TX_STATUS_BADGE[transaction.status] ||
                  'bg-admin-elevated text-admin-ink-soft border border-admin-border'
                }`}
              >
                {transaction.status}
              </span>
            </div>
            <div>
              <span className="text-admin-ink-muted block">Số tiền:</span>
              <strong className="text-base text-admin-ink tabular-nums">
                {formatCurrency(transaction.amount)}
              </strong>
            </div>
            <div>
              <span className="text-admin-ink-muted block">Ref gửi VNPay (vnp_TxnRef):</span>
              <strong className="font-mono text-admin-ink">{transaction.vnpayTxnRef || 'N/A'}</strong>
            </div>
            <div>
              <span className="text-admin-ink-muted block">Mã GD VNPay (vnp_TransactionNo):</span>
              <strong className="font-mono text-admin-ink">
                {transaction.vnpayTransactionNo || 'N/A'}
              </strong>
            </div>
            <div>
              <span className="text-admin-ink-muted block">Ngân hàng / Ví:</span>
              <strong className="text-admin-ink">{transaction.vnpayBankCode || 'N/A'}</strong>
            </div>
            <div>
              <span className="text-admin-ink-muted block">Mã phản hồi VNPay:</span>
              <strong className="text-admin-ink-soft">
                {transaction.vnpayResponseCode
                  ? `${transaction.vnpayResponseCode} — ${
                      VNPAY_CODE_DESC[transaction.vnpayResponseCode] || 'Khác'
                    }`
                  : 'Chưa có'}
              </strong>
            </div>
            <div>
              <span className="text-admin-ink-muted block">Đơn đặt vé:</span>
              <strong className="font-mono text-admin-ink">
                {transaction.bookingId?.bookingCode || 'N/A'}
              </strong>{' '}
              <span className="text-admin-ink-muted">({transaction.bookingId?.status || 'N/A'})</span>
            </div>
            <div>
              <span className="text-admin-ink-muted block">Phim:</span>
              <strong className="text-admin-ink">
                {transaction.bookingId?.showtimeId?.movieId?.title || 'N/A'}
              </strong>
            </div>
            {transaction.adminNote && (
              <div className="sm:col-span-2 pt-2 border-t border-admin-border">
                <span className="text-admin-ink-muted block">Ghi chú đối soát:</span>
                <p className="text-admin-ink-soft mt-0.5">{transaction.adminNote}</p>
              </div>
            )}
            {transaction.refundedAt && (
              <div className="sm:col-span-2">
                <span className="text-cyan-300 tabular-nums">
                  Hoàn tiền lúc{' '}
                  {formatDate(transaction.refundedAt, { hour: '2-digit', minute: '2-digit' })}
                  {transaction.refundedBy?.name ? ` • ${transaction.refundedBy.name}` : ''}
                </span>
              </div>
            )}
          </div>

          {transaction.gatewayResponse && (
            <div className="space-y-1.5">
              <span className="text-admin-ink-muted font-medium block">
                Dữ liệu phản hồi VNPay (Gateway Log):
              </span>
              <pre className="p-3 rounded-md bg-admin-canvas border border-admin-border text-[11px] text-admin-ink-soft overflow-x-auto max-h-56">
                {JSON.stringify(transaction.gatewayResponse, null, 2)}
              </pre>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            {transaction.paymentMethod === 'vnpay' && transaction.vnpayTxnRef && (
              <button
                type="button"
                disabled={queryingId === transaction._id}
                onClick={() => onQueryVnpay(transaction)}
                className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold transition-colors"
              >
                {queryingId === transaction._id ? 'Đang đối soát...' : 'Đối soát QueryDR'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-admin-ink-soft font-medium transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
