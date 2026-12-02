import { formatCurrency, formatDateWithDay } from '../../utils/formatters';

export default function BookingPaymentStep({
  booking = {},
  movie = {},
  showtime = {},
  cinema = {},
  studio = {},
  selectedSeats = [],
  ticketTotalPrice = 0,
  fnbTotalPrice = 0,
  appliedVoucher = null,
  useLoyaltyPoints = false,
  maxUsablePoints = 0,
  loyaltyDiscount = 0,
  finalGrandTotal = 0,
}) {
  return (
    <div className="bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
        <div>
          <span className="text-xs text-ink-muted">Mã đơn đặt vé:</span>
          <p className="font-mono font-extrabold text-xl text-brand-ink">
            {booking.bookingCode}
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-warning/20 text-amber-300 border border-warning/30">
          Chờ Thanh Toán
        </span>
      </div>

      <div className="space-y-2.5 text-xs sm:text-sm text-ink-soft">
        <div className="flex justify-between py-1 border-b border-border-subtle/60">
          <span className="text-ink-muted">Phim & Suất chiếu:</span>
          <span className="font-bold text-ink text-right">
            {movie.title} ({showtime.startTime} - {formatDateWithDay(showtime.date)})
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-border-subtle/60">
          <span className="text-ink-muted">Rạp & Phòng chiếu:</span>
          <span className="font-semibold text-ink">
            {cinema.name} ({studio.name})
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-border-subtle/60">
          <span className="text-ink-muted">Ghế ngồi ({selectedSeats.length} ghế):</span>
          <span className="font-extrabold text-warning">
            {selectedSeats.map((s) => s.code).join(', ')}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-border-subtle/60">
          <span className="text-ink-muted">Tiền vé xem phim:</span>
          <span className="font-bold text-ink">{formatCurrency(ticketTotalPrice)}</span>
        </div>

        {fnbTotalPrice > 0 && (
          <div className="flex justify-between py-1 border-b border-border-subtle/60 text-amber-300">
            <span>Combo Bắp nước bổ sung:</span>
            <span className="font-bold">{formatCurrency(fnbTotalPrice)}</span>
          </div>
        )}

        {appliedVoucher && (
          <div className="flex justify-between py-1 border-b border-border-subtle/60 text-success font-semibold">
            <span>Mã giảm giá ({appliedVoucher.code}):</span>
            <span>-{formatCurrency(appliedVoucher.discount)}</span>
          </div>
        )}

        {useLoyaltyPoints && loyaltyDiscount > 0 && (
          <div className="flex justify-between py-1 border-b border-border-subtle/60 text-success font-semibold">
            <span>Điểm thưởng hội viên ({maxUsablePoints} điểm):</span>
            <span>-{formatCurrency(loyaltyDiscount)}</span>
          </div>
        )}

        <div className="flex justify-between py-3 text-base font-bold text-ink border-t border-border-subtle">
          <span>Tổng số tiền thanh toán:</span>
          <span className="text-2xl text-brand-hover font-black">
            {formatCurrency(finalGrandTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
