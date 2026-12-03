import { ArrowLeft, Coffee, Minus, Plus } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { FNB_ITEMS } from '../../constants/booking';

export default function ConcessionPicker({
  fnbCart = {},
  fnbTotalPrice = 0,
  ticketTotalPrice = 0,
  onUpdateQty,
  onBack,
  onProceed,
}) {
  return (
    <div className="bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-2xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink flex items-center gap-2.5">
            <Coffee className="w-7 h-7 text-warning" />
            <span>Combo Bắp Rang & Nước Ngọt</span>
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Trải nghiệm xem phim trọn vẹn hơn với các combo bắp rang bơ nóng hổi và nước mát lạnh.
          </p>
        </div>

        <div className="text-right">
          <span className="text-xs text-ink-muted block">Tiền bắp nước tạm tính:</span>
          <span className="text-lg font-black text-warning">
            {formatCurrency(fnbTotalPrice)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-6">
        {FNB_ITEMS.map((item) => {
          const qty = fnbCart[item.id] || 0;
          return (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-elevated border border-border-subtle/80 hover:border-warning/50 transition-all flex flex-col justify-between space-y-3"
            >
              <div>
                <h4 className="font-bold text-sm text-ink">{item.name}</h4>
                <p className="text-[11px] text-ink-muted mt-1 line-clamp-2">{item.desc}</p>
                <span className="font-extrabold text-brand-ink text-sm mt-2 block">
                  {formatCurrency(item.price)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border-subtle/80">
                <span className="text-xs text-ink-muted font-medium">Số lượng:</span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={qty === 0}
                    onClick={() => onUpdateQty?.(item.id, -1)}
                    aria-label={`Giảm số lượng ${item.name}`}
                    className="w-7 h-7 rounded-lg bg-elevated-hover hover:bg-border-strong disabled:opacity-30 text-ink flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center font-bold text-sm text-ink">{qty}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty?.(item.id, 1)}
                    aria-label={`Tăng số lượng ${item.name}`}
                    className="w-7 h-7 rounded-lg bg-brand hover:bg-brand-hover text-ink flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-border-subtle">
        <button
          type="button"
          onClick={onBack}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-semibold text-xs bg-elevated-hover text-ink-soft hover:text-ink transition-colors flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại chọn ghế</span>
        </button>

        <button
          type="button"
          onClick={onProceed}
          className="w-full sm:w-auto px-8 py-3 rounded-xl font-extrabold text-sm bg-brand hover:bg-brand-hover text-ink shadow-lg shadow-brand/30 transition-all flex items-center justify-center gap-2"
        >
          <span>
            {fnbTotalPrice > 0
              ? `Xác Nhận & Đến Thanh Toán (${formatCurrency(ticketTotalPrice + fnbTotalPrice)})`
              : 'Bỏ Qua Bắp Nước & Đến Thanh Toán'}
          </span>
        </button>
      </div>
    </div>
  );
}
