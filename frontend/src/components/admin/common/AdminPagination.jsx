export default function AdminPagination({
  page = 1,
  totalPages = 1,
  onPageChange,
  variant = 'standalone',
}) {
  if (totalPages <= 1) return null;

  const wrapperClass =
    variant === 'table-footer'
      ? 'flex items-center justify-between p-4 border-t border-admin-border bg-admin-sidebar text-xs'
      : 'flex items-center justify-center gap-2 pt-2 text-xs';

  const buttonClass =
    variant === 'table-footer'
      ? 'px-3.5 py-1.5 rounded-md bg-admin-elevated border border-admin-border disabled:opacity-40 text-admin-ink-soft hover:text-admin-ink transition-colors'
      : 'px-3.5 py-1.5 rounded-md font-medium bg-admin-surface border border-admin-border disabled:opacity-40 hover:bg-admin-elevated text-admin-ink transition-colors';

  return (
    <div className={wrapperClass}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className={buttonClass}
      >
        Trang trước
      </button>
      <span className="text-admin-ink-muted px-3 tabular-nums">
        Trang <strong className="text-admin-ink">{page}</strong> / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        className={buttonClass}
      >
        Trang sau
      </button>
    </div>
  );
}
