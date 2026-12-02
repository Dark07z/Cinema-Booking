import { Coffee } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { FNB_ITEMS } from '../../constants/booking';

export default function ConcessionPicker({
  fnbCart = {},
  fnbTotalPrice = 0,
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
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-sm text-ink">{item.name}</h4>
                  {qty > 0 && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-brand/20 text-brand-ink shrink-0">
                      x{qty}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-ink-muted mt-1 line-clamp-2">{item.desc}</p>
                <span className="font-extrabold text-brand-ink text-sm mt-2 block">
                  {formatCurrency(item.price)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
