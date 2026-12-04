import React from 'react';
import { Plus, Edit2, Trash2, Power, Tv, Clock } from 'lucide-react';
import AgeBadge from '../../common/AgeBadge';
import { formatCurrency } from '../../../utils/formatters';

export default function RoomScheduleBoard({
  studios = [],
  showtimes = [],
  selectedDate,
  onQuickAddInRoom,
  onEdit,
  onToggleActive,
  onDelete,
}) {
  if (studios.length === 0) {
    return (
      <div className="py-16 text-center rounded-[8px] bg-[#151B26] border border-[#292E39]">
        <p className="text-sm text-[#A6B4C8]">Không có phòng chiếu nào thuộc bộ lọc hiện tại.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {studios.map((studio) => {
        const roomShowtimes = showtimes
          .filter((st) => (st.studioId?._id || st.studioId) === studio._id)
          .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

        return (
          <div
            key={studio._id}
            className="rounded-[8px] bg-[#151B26] border border-[#292E39] overflow-hidden"
          >
            {/* Studio Header */}
            <div className="px-4 py-3 bg-[#121721] border-b border-[#292E39] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-[6px] bg-[#20242D] border border-[#292E39] text-[#EB5E60]">
                  <Tv className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm text-[#F8FAFC]">{studio.name}</h3>
                    <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#20242D] border border-[#383F4E] text-[#A6B4C8]">
                      {studio.screenType}
                    </span>
                    <span className="text-[11px] text-[#7F8EA3] tabular-nums">
                      {studio.totalSeats} ghế
                    </span>
                  </div>
                  <p className="text-[11px] text-[#7F8EA3]">
                    {studio.bioskopId?.name || 'Cụm rạp'} • {roomShowtimes.length} suất chiếu ngày{' '}
                    {selectedDate}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onQuickAddInRoom(studio)}
                className="px-3 py-1.5 rounded-[8px] text-xs font-medium bg-[#20242D] border border-[#383F4E] hover:border-[#EB5E60] text-[#F8FAFC] inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#EB5E60]" />
                <span>Xếp suất phòng này</span>
              </button>
            </div>

            {/* Slots Grid */}
            <div className="p-4">
              {roomShowtimes.length === 0 ? (
                <div className="py-6 text-center rounded-[6px] border border-dashed border-[#292E39] bg-[#10141B]">
                  <p className="text-xs text-[#7F8EA3]">Phòng đang trống trong ngày {selectedDate}.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {roomShowtimes.map((st) => {
                    const soldCount = st.confirmedSeatsCount ?? st.bookedSeats?.length ?? 0;
                    const capacity = st.totalSeats || studio.totalSeats || 100;
                    const fillRate = Math.min(100, Math.round((soldCount / capacity) * 100));

                    return (
                      <div
                        key={st._id}
                        className={`p-3.5 rounded-[8px] border transition-colors flex flex-col justify-between gap-3 ${
                          st.isActive
                            ? 'bg-[#10141B] border-[#292E39] hover:border-[#383F4E]'
                            : 'bg-[#10141B]/60 border-[#292E39] opacity-70'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 tabular-nums">
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FF7578]">
                              <Clock className="w-3.5 h-3.5" />
                              <span>
                                {st.startTime}
                                {st.endTime ? ` – ${st.endTime}` : ''}
                              </span>
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-semibold border ${
                                st.isActive
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                  : 'bg-[#20242D] text-[#A6B4C8] border-[#383F4E]'
                              }`}
                            >
                              {st.isActive ? 'Đang mở' : 'Tạm ngưng'}
                            </span>
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-semibold text-xs text-[#F8FAFC] line-clamp-2">
                              {st.movieId?.title || 'Phim'}
                            </h4>
                            <AgeBadge rating={st.movieId?.ageRating || 'P'} />
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-[#A6B4C8] tabular-nums">
                            <span>
                              {st.format} • {st.language === 'dub' ? 'Lồng tiếng' : 'Phụ đề'}
                            </span>
                            <span className="font-semibold text-emerald-400">
                              {formatCurrency(st.basePrice)}
                              {st.dayMultiplier !== 1 ? ` (x${st.dayMultiplier})` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-[#292E39]">
                          <div className="flex items-center gap-2 tabular-nums">
                            <div className="flex-1 h-1.5 rounded-[4px] bg-[#20242D] overflow-hidden">
                              <div
                                className="h-full rounded-[4px] bg-[#D13239]"
                                style={{ width: `${fillRate}%` }}
                              />
                            </div>
                            <span className="text-[11px] text-[#A6B4C8]">
                              {soldCount}/{capacity} ghế
                            </span>
                          </div>

                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleActive(st)}
                              className="px-2 py-1 rounded-[6px] bg-[#20242D] border border-[#292E39] hover:border-[#383F4E] text-[11px] text-[#A6B4C8] hover:text-[#F8FAFC] inline-flex items-center gap-1"
                              title={st.isActive ? 'Tạm ngưng bán vé' : 'Mở lại bán vé'}
                            >
                              <Power className="w-3 h-3" />
                              <span>{st.isActive ? 'Tạm ngưng' : 'Mở bán'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(st)}
                              className="p-1.5 rounded-[6px] bg-[#20242D] border border-[#292E39] hover:border-[#383F4E] text-sky-400"
                              title="Chỉnh sửa suất chiếu"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(st._id)}
                              className="p-1.5 rounded-[6px] bg-[#20242D] border border-[#292E39] hover:border-[#D13239] text-[#FF7578]"
                              title="Xóa suất chiếu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
