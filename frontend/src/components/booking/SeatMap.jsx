import { useMemo } from 'react';
import { Check, Clock, X } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

const SEAT_TYPE_STYLES = {
  vip: 'bg-amber-950/30 border-warning/50 text-amber-300 hover:border-amber-400 hover:scale-105',
  couple: 'bg-pink-950/30 border-couple/50 text-pink-300 hover:border-pink-400 hover:scale-105',
  standard: 'bg-elevated border-border-strong text-ink-soft hover:border-ink-muted hover:scale-105',
};

function getSeatClass(seat, isSelected) {
  if (isSelected) {
    return 'bg-brand border-brand-hover text-ink font-extrabold shadow-md shadow-brand/40 scale-105 ring-2 ring-brand-ink';
  }
  if (seat.isLocked) {
    return 'bg-amber-900/30 border-warning/50 text-amber-400/80 cursor-not-allowed pointer-events-none opacity-70 animate-pulse ring-1 ring-warning/30';
  }
  if (seat.isBooked) {
    return 'bg-slate-900/80 border-border-subtle/80 text-slate-600 cursor-not-allowed pointer-events-none opacity-50';
  }
  if (seat.isLockedByMe) {
    return 'bg-rose-950/40 border-brand-hover/80 text-rose-300 ring-1 ring-brand-hover/50';
  }
  return SEAT_TYPE_STYLES[seat.seatType] || SEAT_TYPE_STYLES.standard;
}

function getSeatTooltip(seat, isSelected) {
  if (isSelected || seat.isLockedByMe) {
    return `Ghế bạn đang chọn: ${seat.code} (${formatCurrency(seat.price)})`;
  }
  if (seat.isLocked) {
    return `Ghế ${seat.code} (Đang có người giữ chỗ)`;
  }
  if (seat.isBooked) {
    return `Ghế ${seat.code} (Đã bán)`;
  }
  if (seat.seatType === 'couple') {
    return `Ghế đôi ${seat.code} (Dành cho 2 người - ${formatCurrency(seat.price)})`;
  }
  return `Ghế ${seat.code} (${seat.seatType?.toUpperCase()} - ${formatCurrency(seat.price)})`;
}

export default function SeatMap({
  seats = [],
  selectedSeats = [],
  onToggleSeat,
}) {
  const { sortedRowKeys, rows } = useMemo(() => {
    const rowMap = {};
    for (const seat of seats) {
      if (!rowMap[seat.row]) rowMap[seat.row] = [];
      rowMap[seat.row].push(seat);
    }

    const sortedKeys = Object.keys(rowMap).sort();
    for (const key of sortedKeys) {
      rowMap[key].sort((a, b) => a.number - b.number);
    }

    return { sortedRowKeys: sortedKeys, rows: rowMap };
  }, [seats]);

  return (
    <div className="w-full bg-well border border-border-subtle/90 rounded-2xl p-4 sm:p-8 flex flex-col items-center">
      <div className="w-full max-w-2xl mb-12 flex flex-col items-center">
        <div className="w-4/5 h-2 bg-brand-hover rounded-full mb-3" />
        <p className="text-xs uppercase font-bold tracking-[0.25em] text-ink-muted select-none">
          MÀN HÌNH / SCREEN
        </p>
      </div>

      <div className="overflow-x-auto w-full flex justify-center pb-6">
        <div className="flex flex-col gap-2.5 min-w-max">
          {sortedRowKeys.map((rowKey) => (
            <div key={rowKey} className="flex items-center gap-2">
              <div className="w-6 text-xs font-bold text-ink-muted text-center select-none">
                {rowKey}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {rows[rowKey].map((seat) => {
                  const isSelected = selectedSeats.some((s) => s.code === seat.code);
                  const isUnavailable =
                    (seat.isBooked || seat.isLocked) && !isSelected && !seat.isLockedByMe;
                  const isDoubleWidthCouple =
                    seat.seatType === 'couple' &&
                    (seat.code?.includes('-') || rows[rowKey]?.length <= 6);

                  return (
                    <button
                      type="button"
                      key={seat._id || seat.code}
                      disabled={isUnavailable}
                      onClick={() => onToggleSeat?.(seat)}
                      title={getSeatTooltip(seat, isSelected)}
                      className={`relative ${
                        isDoubleWidthCouple ? 'w-16 sm:w-[74px]' : 'w-7 h-7 sm:w-8 sm:h-8'
                      } h-7 sm:h-8 rounded-lg border font-semibold flex items-center justify-center transition-all select-none ${getSeatClass(
                        seat,
                        isSelected
                      )}`}
                    >
                      <span
                        className={
                          isDoubleWidthCouple
                            ? 'text-[9px] sm:text-[10px] font-bold tracking-tight'
                            : 'text-[11px]'
                        }
                      >
                        {seat.code?.includes('-')
                          ? seat.code
                          : isDoubleWidthCouple
                          ? `CP${seat.number}`
                          : seat.number}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="w-6 text-xs font-bold text-ink-muted text-center select-none">
                {rowKey}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="w-full max-w-3xl pt-6 mt-4 border-t border-border-subtle/80 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-ink-soft">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded border border-border-strong bg-elevated" />
          <span>Ghế thường</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded border border-warning/50 bg-amber-950/30 text-amber-300 flex items-center justify-center text-[10px] font-bold">
            VIP
          </div>
          <span>Ghế VIP</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded border border-couple/50 bg-pink-950/30 text-pink-300 flex items-center justify-center text-[10px] font-bold">
            CP
          </div>
          <span>Ghế đôi</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-brand border border-brand-hover text-ink flex items-center justify-center">
            <Check className="w-3 h-3" />
          </div>
          <span>Đang chọn</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-amber-900/30 border border-warning/50 text-amber-400 flex items-center justify-center animate-pulse">
            <Clock className="w-3 h-3" />
          </div>
          <span>Đang giữ chỗ</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-slate-900 border border-border-subtle text-slate-600 flex items-center justify-center">
            <X className="w-3 h-3" />
          </div>
          <span>Đã bán</span>
        </div>
      </div>
    </div>
  );
}
