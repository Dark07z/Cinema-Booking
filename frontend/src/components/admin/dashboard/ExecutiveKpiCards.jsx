import { formatCurrency } from '../../../utils/formatters';

function DeltaBadge({ delta, suffix = '%', isPoints = false }) {
  if (delta === null || delta === undefined) {
    return (
      <span className="inline-block px-1.5 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 tabular-nums">
        Mới
      </span>
    );
  }

  if (delta === 0) {
    return (
      <span className="inline-block px-1.5 py-0.5 rounded text-[11px] font-medium bg-admin-elevated text-admin-ink-muted border border-admin-border tabular-nums">
        0{suffix}
      </span>
    );
  }

  const isPositive = delta > 0;
  const colorClass = isPositive
    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    : 'bg-admin-accent/15 text-admin-accent-ink border-admin-accent/40';

  const formatted = `${isPositive ? '+' : ''}${delta}${isPoints ? ' đ%' : suffix}`;

  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-medium border tabular-nums ${colorClass}`}>
      {formatted}
    </span>
  );
}

export default function ExecutiveKpiCards({ kpis }) {
  const revenue = kpis?.revenue || {};
  const ticketsSold = kpis?.ticketsSold || {};
  const aov = kpis?.averageOrderValue || {};
  const occupancy = kpis?.occupancyRate || {};
  const newUsers = kpis?.newUsers || {};

  const cards = [
    {
      key: 'revenue',
      label: 'Doanh thu thực thu',
      value: formatCurrency(revenue.value || 0),
      delta: revenue.deltaPercent,
      isPoints: false,
      sublabel: `${(revenue.ordersCount || 0).toLocaleString('vi-VN')} đơn xác nhận`,
    },
    {
      key: 'tickets',
      label: 'Vé đã bán',
      value: `${(ticketsSold.value || 0).toLocaleString('vi-VN')} vé`,
      delta: ticketsSold.deltaPercent,
      isPoints: false,
      sublabel: `${(ticketsSold.capacitySold || 0).toLocaleString('vi-VN')} chỗ ngồi`,
    },
    {
      key: 'aov',
      label: 'Giá trị đơn trung bình',
      value: formatCurrency(aov.value || 0),
      delta: aov.deltaPercent,
      isPoints: false,
      sublabel: `${aov.avgSeatsPerOrder || 0} vé / đơn`,
    },
    {
      key: 'occupancy',
      label: 'Tỷ lệ lấp đầy',
      value: `${occupancy.value ?? 0}%`,
      delta: occupancy.deltaPoints,
      isPoints: true,
      sublabel: `${(occupancy.occupiedCapacity || 0).toLocaleString('vi-VN')} / ${(
        occupancy.totalCapacity || 0
      ).toLocaleString('vi-VN')} chỗ • ${occupancy.showtimesCount || 0} suất`,
      progress: occupancy.value || 0,
    },
    {
      key: 'users',
      label: 'Hội viên mới',
      value: `${(newUsers.value || 0).toLocaleString('vi-VN')}`,
      delta: newUsers.deltaPercent,
      isPoints: false,
      sublabel: `Tổng ${(newUsers.totalUsers || 0).toLocaleString('vi-VN')} tài khoản`,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
      {cards.map((card) => (
        <div
          key={card.key}
          className="p-4 rounded-lg bg-admin-surface border border-admin-border flex flex-col justify-between gap-3"
        >
          <span className="text-xs font-medium text-admin-ink-muted">{card.label}</span>

          <div className="space-y-2">
            <div className="text-xl sm:text-2xl font-bold text-admin-ink tabular-nums tracking-tight">
              {card.value}
            </div>

            {typeof card.progress === 'number' && (
              <div className="w-full h-1.5 rounded bg-admin-elevated overflow-hidden">
                <div
                  className="h-full rounded bg-admin-accent transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, card.progress))}%` }}
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-admin-border">
            <DeltaBadge delta={card.delta} isPoints={card.isPoints} />
            <span className="text-[11px] text-admin-ink-muted truncate tabular-nums" title={card.sublabel}>
              {card.sublabel}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
