import { getAgeRatingColor } from '../../utils/formatters';

export default function AgeBadge({ rating = 'P', showDesc = false, className = '' }) {
  const { badge, desc } = getAgeRatingColor(rating);

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        title={desc}
        className={`px-2 py-0.5 rounded text-xs font-bold tracking-wider uppercase shadow-sm ${badge}`}
      >
        {rating}
      </span>
      {showDesc && (
        <span className="text-xs text-slate-400 hidden sm:inline">{desc}</span>
      )}
    </div>
  );
}
