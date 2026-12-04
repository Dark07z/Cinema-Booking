export default function AdminDateRangeFilter({
  label = 'Ngày:',
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-admin-border text-xs">
      <span className="text-admin-ink-muted">{label}</span>
      <input
        type="date"
        aria-label="Từ ngày"
        value={dateFrom}
        onChange={(e) => onDateFromChange(e.target.value)}
        className="px-2.5 py-1.5 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink tabular-nums focus:outline-none focus:border-admin-accent"
      />
      <span className="text-admin-ink-muted">đến</span>
      <input
        type="date"
        aria-label="Đến ngày"
        value={dateTo}
        onChange={(e) => onDateToChange(e.target.value)}
        className="px-2.5 py-1.5 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink tabular-nums focus:outline-none focus:border-admin-accent"
      />
    </div>
  );
}
