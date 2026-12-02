import { ArrowLeft, Award, CheckCircle2, CreditCard, ShieldCheck, Tag, X } from 'lucide-react';
import { formatCurrency, formatDateWithDay } from '../../utils/formatters';
import { LOYALTY_POINT_RATE } from '../../constants/booking';

export default function BookingPaymentStep({
  booking = {},
  movie = {},
  showtime = {},
  cinema = {},
  studio = {},
  selectedSeats = [],
  ticketTotalPrice = 0,
  fnbTotalPrice = 0,
  voucherCode = '',
  setVoucherCode,
  onApplyVoucher,
  appliedVoucher = null,
  user = {},
  useLoyaltyPoints = false,
  setUseLoyaltyPoints,
  maxUsablePoints = 0,
  loyaltyDiscount = 0,
  finalGrandTotal = 0,
  isRedirectingVnpay = false,
  onProceedPayment,
  onBack,
  onCancelBooking,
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

      <form onSubmit={onApplyVoucher} className="p-4 rounded-2xl bg-elevated border border-border-subtle space-y-2">
        <label className="text-xs font-bold text-ink flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-brand-ink" />
          <span>Mã Giảm Giá / Voucher Khuyến Mãi</span>
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Nhập mã (VD: NCCVIP, CHAOBANMOI)..."
            value={voucherCode}
            onChange={(e) => setVoucherCode?.(e.target.value.toUpperCase())}
            className="flex-1 px-3.5 py-2 rounded-xl bg-surface border border-border-strong text-xs font-mono uppercase text-ink focus:outline-none focus:border-brand-hover"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-bold bg-elevated-hover hover:bg-border-strong text-ink transition-colors"
          >
            Áp Dụng
          </button>
        </div>
        {appliedVoucher && (
          <p className="text-[11px] text-success font-semibold flex items-center gap-1 mt-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>{appliedVoucher.desc}</span>
          </p>
        )}
      </form>

      {user?.loyaltyPoints > 0 && (
        <div className="p-4 rounded-2xl bg-amber-950/20 border border-warning/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-warning" />
            <div>
              <span className="text-xs font-bold text-ink block">
                Đổi Điểm Hội Viên (Bạn có {user.loyaltyPoints} điểm)
              </span>
              <span className="text-[11px] text-ink-muted">
                Sử dụng {maxUsablePoints} điểm để giảm {formatCurrency(maxUsablePoints * LOYALTY_POINT_RATE)}
              </span>
            </div>
          </div>

          <input
            type="checkbox"
            checked={useLoyaltyPoints}
            onChange={(e) => setUseLoyaltyPoints?.(e.target.checked)}
            className="w-5 h-5 accent-brand rounded cursor-pointer"
          />
        </div>
      )}

      <div className="p-4 rounded-2xl bg-elevated border border-border-strong/80 space-y-1.5">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <ShieldCheck className="w-4 h-4 text-success" />
          <span>Cổng thanh toán VNPay Sandbox</span>
        </div>
        <p className="text-xs text-ink-muted">
          Hỗ trợ quét mã VNPAY-QR qua ứng dụng ngân hàng, thẻ ATM nội địa & quốc tế Visa/Mastercard an toàn 100%.
        </p>
      </div>

      <div className="space-y-3 pt-2">
        <button
          type="button"
          disabled={isRedirectingVnpay}
          onClick={onProceedPayment}
          className="w-full py-3.5 rounded-xl font-extrabold text-base bg-brand hover:bg-brand-hover disabled:opacity-50 text-ink shadow-xl shadow-brand/30 transition-all flex items-center justify-center gap-2"
        >
          {isRedirectingVnpay ? (
            <span>Đang kết nối cổng VNPay...</span>
          ) : (
            <>
              <CreditCard className="w-5 h-5" />
              <span>Thanh Toán Ngay Qua VNPay</span>
            </>
          )}
        </button>

        <div className="flex items-center justify-between text-xs pt-2">
          <button
            type="button"
            onClick={onBack}
            className="text-ink-muted hover:text-ink flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Đổi món bắp nước</span>
          </button>
          <button
            type="button"
            onClick={onCancelBooking}
            className="text-ink-muted hover:text-brand-ink flex items-center gap-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Hủy giữ vé</span>
          </button>
        </div>
      </div>
    </div>
  );
}
