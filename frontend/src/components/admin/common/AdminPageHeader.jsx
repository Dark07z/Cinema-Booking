export default function AdminPageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-admin-border">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-admin-ink tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm text-admin-ink-muted mt-1">{subtitle}</p>}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">{actions}</div>
      )}
    </div>
  );
}
