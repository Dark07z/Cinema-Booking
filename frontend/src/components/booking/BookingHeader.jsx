import { ArrowLeft, Calendar, Clock, MapPin } from 'lucide-react';
import AgeBadge from '../common/AgeBadge';
import { formatDateWithDay } from '../../utils/formatters';

const STEP_LABELS = {
  1: 'Chọn Ghế',
  2: 'Chọn Bắp Nước',
  3: 'Thanh Toán & Đổi Thưởng',
};

export default function BookingHeader({
  currentStep,
  onBack,
  movie = {},
  showtime = {},
  cinema = {},
  studio = {},
}) {
  return (
    <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-subtle pb-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại"
          className="p-2 rounded-xl bg-elevated-hover/80 hover:bg-border-strong text-ink-soft transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-brand/20 text-brand-ink border border-brand-hover/30">
              Bước {currentStep}/3: {STEP_LABELS[currentStep]}
            </span>
            <AgeBadge rating={movie.ageRating} />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-ink mt-1">
            {movie.title}
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border-subtle">
          <Calendar className="w-3.5 h-3.5 text-brand-ink" />
          <span>{formatDateWithDay(showtime.date)}</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border-subtle">
          <Clock className="w-3.5 h-3.5 text-brand-ink" />
          <span className="font-bold text-ink">{showtime.startTime}</span>
          <span>({showtime.format})</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border-subtle">
          <MapPin className="w-3.5 h-3.5 text-brand-ink" />
          <span>{cinema.name} • {studio.name}</span>
        </div>
      </div>
    </div>
  );
}
