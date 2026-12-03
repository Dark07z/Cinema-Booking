import Modal from '../../common/Modal';
import TicketCard from '../../booking/TicketCard';
import { formatCurrency, formatDate } from '../../../utils/formatters';

export default function BookingDetailModal({ booking, onClose }) {
  return (
    <Modal
      isOpen={!!booking}
      onClose={onClose}
      title={`Chi tiết đơn vé — ${booking?.bookingCode || ''}`}
      maxWidth="max-w-3xl"
    >
      {booking && (
        <div className="space-y-5">
          <TicketCard booking={booking} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-admin-surface border border-admin-border space-y-2">
              <h4 className="font-semibold text-admin-ink pb-2 border-b border-admin-border">
                Khách hàng &amp; Soát vé
              </h4>
              <p className="text-admin-ink-soft">
                Họ tên: <strong className="text-admin-ink">{booking.userId?.name || 'N/A'}</strong>
              </p>
              <p className="text-admin-ink-soft">Email: {booking.userId?.email || 'N/A'}</p>
              <p className="text-admin-ink-soft tabular-nums">
                SĐT: {booking.userId?.phone || 'N/A'}
              </p>

              {booking.discount?.amount > 0 && (
                <p className="text-emerald-400 tabular-nums">
                  Ưu đãi: <strong>-{formatCurrency(booking.discount.amount)}</strong>
                  {booking.discount.voucherCode ? ` (${booking.discount.voucherCode})` : ''}
                  {booking.discount.pointsUsed > 0 ? ` (${booking.discount.pointsUsed} điểm)` : ''}
                </p>
              )}

              {booking.checkIn?.isDone ? (
                <p className="text-sky-300 pt-1 tabular-nums">
                  Check-in:{' '}
                  <strong>{formatDate(booking.checkIn.time, { hour: '2-digit', minute: '2-digit' })}</strong>
                  {booking.checkIn.staffId?.name ? ` • ${booking.checkIn.staffId.name}` : ''}
                </p>
              ) : (
                <p className="text-admin-ink-muted pt-1">Chưa soát vé vào rạp</p>
              )}

              {booking.cancelReason && (
                <p className="text-rose-300 pt-1">
                  Lý do hủy: <strong>{booking.cancelReason}</strong>
                </p>
              )}
            </div>

            <div className="p-4 rounded-lg bg-admin-surface border border-admin-border space-y-2">
              <h4 className="font-semibold text-admin-ink pb-2 border-b border-admin-border">
                Giao dịch thanh toán
              </h4>
              {booking.latestTransaction ? (
                <>
                  <p className="text-admin-ink-soft">
                    Mã GD:{' '}
                    <strong className="font-mono text-admin-ink">
                      {booking.latestTransaction.transactionCode}
                    </strong>
                  </p>
                  <p className="text-admin-ink-soft">
                    Phương thức:{' '}
                    <strong className="uppercase text-admin-ink">
                      {booking.latestTransaction.paymentMethod}
                    </strong>{' '}
                    • <strong className="uppercase">{booking.latestTransaction.status}</strong>
                  </p>
                  <p className="text-admin-ink-soft">
                    Ref VNPay:{' '}
                    <span className="font-mono">{booking.latestTransaction.vnpayTxnRef || 'N/A'}</span>
                  </p>
                  <p className="text-admin-ink-soft">
                    Mã GD VNPay:{' '}
                    <span className="font-mono">
                      {booking.latestTransaction.vnpayTransactionNo || 'N/A'}
                    </span>{' '}
                    ({booking.latestTransaction.vnpayBankCode || 'N/A'})
                  </p>
                  {booking.latestTransaction.paymentDate && (
                    <p className="text-admin-ink-soft tabular-nums">
                      Thanh toán:{' '}
                      {formatDate(booking.latestTransaction.paymentDate, {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-admin-ink-muted">Chưa phát sinh giao dịch.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
