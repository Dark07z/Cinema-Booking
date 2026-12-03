export default function AdminKpiStrip({
  items = [],
  columnsClass = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
}) {
  return (
    <div className={`grid ${columnsClass} gap-3`}>
      {items.map((item) => {
        const baseClass = `text-left p-3.5 rounded-lg bg-admin-surface border transition-colors ${
          item.borderClass || 'border-admin-border'
        } ${item.colSpanClass || ''}`;

        const content = (
          <>
            <span className="text-[11px] text-admin-ink-muted block">{item.label}</span>
            <span
              className={`font-bold tabular-nums mt-0.5 block ${item.valueSizeClass || 'text-xl'} ${
                item.valueColor || 'text-admin-ink'
              }`}
            >
              {item.value}
            </span>
          </>
        );

        if (!item.onClick) {
          return (
            <div key={item.key || item.label} className={baseClass}>
              {content}
            </div>
          );
        }

        return (
          <button
            key={item.key || item.label}
            type="button"
            onClick={item.onClick}
            className={`${baseClass} ${
              item.active
                ? 'border-admin-accent bg-admin-accent/10'
                : 'hover:border-admin-border-strong'
            }`}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
