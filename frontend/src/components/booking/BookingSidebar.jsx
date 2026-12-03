import { CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { MAX_SEATS_PER_BOOKING } from '../../constants/booking';

export default function BookingSidebar({
  selectedSeats = [],
  showtime = {},
  ticketTotalPrice = 0,
  isSubmitting = false,
  onConfirmSeats,
}) {
  return (
    <div className="sticky top-24 bg-surface border border-border-subtle rounded-2xl p-5 shadow-xl space-y-4">
      <h3 className="font-bold text-base text-ink pb-3 border-b border-border-subtle flex items-center justify-between">
        <span>Thông Tin Vé</span>
        <span className="text-xs text-ink-muted font-normal">
          {selectedSeats.length}/{MAX_SEATS_PER_BOOKING} ghế
        </span>
      </h3>

      <div>
        <span className="text-xs text-ink-muted block mb-1">Ghế đang chọn:</span>
        {selectedSeats.length === 0 ? (
          <p className="text-xs text-ink-muted italic">Chưa chọn ghế nào.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {selectedSeats.map((s) => (
              <span
                key={s.code}
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-brand text-ink shadow-sm"
              >
                {s.code} ({formatCurrency(s.price)})
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-border-subtle space-y-2 text-xs text-ink-soft">
        <div className="flex justify-between">
          <span>Giá vé cơ bản:</span>
          <span>{formatCurrency(showtime.basePrice)}</span>
        </div>
        {showtime.dayMultiplier !== 1 && (
          <div className="flex justify-between text-warning">
            <span>Hệ số ngày (cuối tuần/lễ):</span>
            <span>x{showtime.dayMultiplier}</span>
          </div>
        )}
        <div className="flex justify-between pt-2 border-t border-border-subtle/80 font-bold text-sm text-ink">
          <span>Tổng tiền vé:</span>
          <span className="text-lg text-brand-hover font-extrabold">
            {formatCurrency(ticketTotalPrice)}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={selectedSeats.length === 0 || isSubmitting}
        onClick={onConfirmSeats}
        className="w-full py-3 rounded-xl font-bold text-sm bg-brand hover:bg-brand-hover disabled:opacity-40 text-ink shadow-lg shadow-brand/30 transition-all flex items-center justify-center gap-2"
      >
        {isSubmitting ? (
          <span>Đang giữ chỗ...</span>
        ) : (
          <>
            <CreditCard className="w-4 h-4" />
            <span>Tiếp Tục & Chọn Bắp Nước</span>
          </>
        )}
      </button>

      <div className="pt-2 text-[11px] text-ink-muted leading-relaxed text-center">
        * Ghế được giữ tự động trong <strong>7 phút</strong> sau khi bạn bấm tiếp tục.
      </div>
    </div>
  );
}
