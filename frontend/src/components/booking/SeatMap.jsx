import { useMemo } from 'react';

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
                  const isDoubleWidthCouple =
                    seat.seatType === 'couple' &&
                    (seat.code?.includes('-') || rows[rowKey]?.length <= 6);

                  return (
                    <button
                      type="button"
                      key={seat._id || seat.code}
                      onClick={() => onToggleSeat?.(seat)}
                      className={`relative ${
                        isDoubleWidthCouple ? 'w-16 sm:w-[74px]' : 'w-7 h-7 sm:w-8 sm:h-8'
                      } h-7 sm:h-8 rounded-lg border font-semibold flex items-center justify-center transition-all select-none ${
                        isSelected
                          ? 'bg-brand border-brand-hover text-ink font-extrabold'
                          : 'bg-elevated border-border-strong text-ink-soft hover:border-ink-muted hover:scale-105'
                      }`}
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
    </div>
  );
}
