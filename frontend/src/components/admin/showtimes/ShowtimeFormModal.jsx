import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Plus, X, AlertTriangle } from 'lucide-react';
import Modal from '../../common/Modal';
import { showtimeApi } from '../../../api/showtimes';

const PRESET_TIMES = ['09:00', '11:30', '14:00', '16:30', '19:00', '21:30', '23:15'];
const VALID_FORMATS = new Set(['2D', '3D', 'IMAX', '4DX']);

function parseTimeMinutes(timeStr) {
  const match = String(timeStr || '').trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatEndTime(startTime, durationMin = 120, bufferMin = 15) {
  const start = parseTimeMinutes(startTime);
  if (start === null) return '';
  const endTotal = (start + (Number(durationMin) || 120)) % 1440;
  const cleanTotal = (start + (Number(durationMin) || 120) + bufferMin) % 1440;
  const pad = (n) => String(n).padStart(2, '0');
  const endStr = `${pad(Math.floor(endTotal / 60))}:${pad(endTotal % 60)}`;
  const cleanStr = `${pad(Math.floor(cleanTotal / 60))}:${pad(cleanTotal % 60)}`;
  return `${endStr} (dọn đến ${cleanStr})`;
}

function isWeekendStr(dateStr) {
  if (!dateStr) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 || day === 5 || day === 6;
}

export default function ShowtimeFormModal({
  isOpen,
  onClose,
  editingShowtime,
  formData,
  setFormData,
  selectedTimes,
  setSelectedTimes,
  skipConflicts,
  setSkipConflicts,
  movies = [],
  cinemas = [],
  studios = [],
  onSubmit,
  isSubmitting = false,
}) {
  const [customTimeInput, setCustomTimeInput] = useState('20:00');

  const isEditing = Boolean(editingShowtime);
  const hasBookings = Boolean(
    editingShowtime && (editingShowtime.bookedSeats?.length > 0 || editingShowtime.confirmedSeatsCount > 0)
  );

  const nowShowingMovies = useMemo(
    () => movies.filter((m) => m.status === 'now_showing'),
    [movies]
  );
  const comingSoonMovies = useMemo(
    () => movies.filter((m) => m.status === 'coming_soon'),
    [movies]
  );
  const endedEditingMovie = useMemo(() => {
    if (!editingShowtime?.movieId) return null;
    const m = editingShowtime.movieId;
    if (typeof m === 'object' && m.status === 'ended') return m;
    return movies.find((item) => item._id === (m?._id || m) && item.status === 'ended') || null;
  }, [editingShowtime, movies]);

  const availableStudios = useMemo(
    () =>
      studios.filter(
        (s) =>
          !formData.bioskopId ||
          s.bioskopId?._id === formData.bioskopId ||
          s.bioskopId === formData.bioskopId
      ),
    [studios, formData.bioskopId]
  );

  const selectedMovieObj = useMemo(
    () => movies.find((m) => m._id === formData.movieId) || null,
    [movies, formData.movieId]
  );

  // Fetch existing slots for the chosen studio & date to guide the scheduler
  const { data: roomDayData } = useQuery({
    queryKey: ['admin-room-day-slots', formData.studioId, formData.date],
    queryFn: () =>
      showtimeApi.getAdminShowtimes({
        studioId: formData.studioId,
        date: formData.date,
        status: 'all',
        limit: 50,
      }),
    enabled: isOpen && Boolean(formData.studioId && formData.date),
  });

  const existingRoomSlots = useMemo(() => {
    const items = roomDayData?.data || [];
    return items.filter((item) => !editingShowtime || item._id !== editingShowtime._id);
  }, [roomDayData, editingShowtime]);

  const handleCinemaChange = (nextBioskopId) => {
    const matchingStudios = studios.filter(
      (s) => (s.bioskopId?._id || s.bioskopId) === nextBioskopId
    );
    const firstStudio = matchingStudios[0];
    const nextFormat =
      firstStudio && VALID_FORMATS.has(firstStudio.screenType)
        ? firstStudio.screenType
        : formData.format;

    setFormData({
      ...formData,
      bioskopId: nextBioskopId,
      studioId: firstStudio?._id || '',
      format: nextFormat,
    });
  };

  const handleStudioChange = (nextStudioId) => {
    const st = studios.find((s) => s._id === nextStudioId);
    const suggestedFormat = st && VALID_FORMATS.has(st.screenType) ? st.screenType : formData.format;
    setFormData({
      ...formData,
      studioId: nextStudioId,
      format: suggestedFormat,
    });
  };

  const handleDateChange = (nextDate) => {
    const suggestedMultiplier = isEditing
      ? formData.dayMultiplier
      : isWeekendStr(nextDate)
      ? 1.2
      : 1.0;
    setFormData({
      ...formData,
      date: nextDate,
      dayMultiplier: suggestedMultiplier,
    });
  };

  const handleToggleTime = (timeStr) => {
    if (selectedTimes.includes(timeStr)) {
      setSelectedTimes(selectedTimes.filter((t) => t !== timeStr));
    } else {
      setSelectedTimes([...selectedTimes, timeStr].sort());
    }
  };

  const handleAddCustomTime = () => {
    const trimmed = customTimeInput.trim();
    if (parseTimeMinutes(trimmed) === null) return;
    if (!selectedTimes.includes(trimmed)) {
      setSelectedTimes([...selectedTimes, trimmed].sort());
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Cập nhật suất chiếu' : 'Xếp suất chiếu mới (1 hoặc nhiều khung giờ)'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {hasBookings && (
          <div className="p-3 rounded-[8px] bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Suất chiếu này đã có khách đặt vé/giữ chỗ. Bạn chỉ có thể bật/tạm ngưng hoặc điều chỉnh giá vé, không thể đổi Phim, Rạp, Phòng hay Ngày/Giờ.
            </span>
          </div>
        )}

        {/* Movie selection */}
        <div>
          <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
            Chọn phim chiếu *
          </label>
          <select
            value={formData.movieId}
            onChange={(e) => setFormData({ ...formData, movieId: e.target.value })}
            required
            disabled={hasBookings}
            className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] disabled:opacity-60 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="">-- Chọn phim --</option>
            {nowShowingMovies.length > 0 && (
              <optgroup label="Đang chiếu (Now Showing)">
                {nowShowingMovies.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.title} ({m.duration} phút)
                  </option>
                ))}
              </optgroup>
            )}
            {comingSoonMovies.length > 0 && (
              <optgroup label="Sắp chiếu (Suất chiếu sớm)">
                {comingSoonMovies.map((m) => (
                  <option key={m._id} value={m._id}>
                    [Sắp chiếu] {m.title} ({m.duration} phút)
                  </option>
                ))}
              </optgroup>
            )}
            {endedEditingMovie && (
              <optgroup label="Phim đã dừng chiếu">
                <option value={endedEditingMovie._id}>
                  [Đã dừng] {endedEditingMovie.title} ({endedEditingMovie.duration} phút)
                </option>
              </optgroup>
            )}
          </select>
        </div>

        {/* Cinema, Studio, Date, Format, Language, Price, Multiplier */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Rạp chiếu *</label>
            <select
              value={formData.bioskopId}
              onChange={(e) => handleCinemaChange(e.target.value)}
              required
              disabled={hasBookings}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] disabled:opacity-60 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            >
              <option value="">-- Chọn rạp --</option>
              {cinemas.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Phòng chiếu *</label>
            <select
              value={formData.studioId}
              onChange={(e) => handleStudioChange(e.target.value)}
              required
              disabled={hasBookings}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] disabled:opacity-60 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            >
              <option value="">-- Chọn phòng chiếu --</option>
              {availableStudios.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.screenType} • {s.totalSeats} ghế)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Ngày chiếu *</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => handleDateChange(e.target.value)}
              required
              disabled={hasBookings}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] disabled:opacity-60 text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          {isEditing ? (
            <div>
              <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
                Giờ chiếu (HH:mm) *
              </label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                required
                disabled={hasBookings}
                className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] disabled:opacity-60 text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Định dạng *</label>
              <select
                value={formData.format}
                onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
              >
                <option value="2D">2D</option>
                <option value="3D">3D</option>
                <option value="IMAX">IMAX</option>
                <option value="4DX">4DX</option>
              </select>
            </div>
          )}

          {isEditing && (
            <div>
              <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Định dạng *</label>
              <select
                value={formData.format}
                onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
              >
                <option value="2D">2D</option>
                <option value="3D">3D</option>
                <option value="IMAX">IMAX</option>
                <option value="4DX">4DX</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Ngôn ngữ *</label>
            <select
              value={formData.language}
              onChange={(e) => setFormData({ ...formData, language: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            >
              <option value="sub">Phụ đề (Sub)</option>
              <option value="dub">Lồng tiếng (Dub)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Giá vé cơ bản (VNĐ) *
            </label>
            <input
              type="number"
              min="0"
              step="5000"
              value={formData.basePrice}
              onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Hệ số ngày {isWeekendStr(formData.date) ? '(Cuối tuần gợi ý x1.2)' : '(Ngày thường x1.0)'}
            </label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={formData.dayMultiplier}
              onChange={(e) => setFormData({ ...formData, dayMultiplier: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />
          </div>
        </div>

        {/* Multi-Slot Time Picker (Create mode) */}
        {!isEditing && (
          <div className="p-3.5 rounded-[8px] bg-[#10141B] border border-[#292E39] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#EB5E60]" />
                <span>Chọn khung giờ chiếu ({selectedTimes.length} suất đã chọn)</span>
              </span>

              <div className="flex items-center gap-1.5">
                <input
                  type="time"
                  value={customTimeInput}
                  onChange={(e) => setCustomTimeInput(e.target.value)}
                  className="px-2.5 py-1 rounded-[6px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTime}
                  className="px-2.5 py-1 rounded-[6px] bg-[#20242D] border border-[#383F4E] hover:bg-[#292E39] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 text-[#EB5E60]" />
                  <span>Thêm giờ</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_TIMES.map((timeStr) => {
                const active = selectedTimes.includes(timeStr);
                return (
                  <button
                    key={timeStr}
                    type="button"
                    onClick={() => handleToggleTime(timeStr)}
                    className={`px-2.5 py-1.5 rounded-[6px] text-xs font-semibold border tabular-nums transition-colors ${
                      active
                        ? 'bg-[#D13239] border-[#D13239] text-white'
                        : 'bg-[#151B26] border-[#292E39] text-[#A6B4C8] hover:border-[#383F4E] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {timeStr}
                  </button>
                );
              })}
            </div>

            {selectedTimes.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#292E39]">
                <span className="text-[11px] text-[#7F8EA3] block">
                  Khung giờ dự kiến (kèm 15 phút dọn phòng):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTimes.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[4px] bg-[#20242D] border border-[#383F4E] text-[11px] text-[#F8FAFC] tabular-nums"
                    >
                      <span>
                        <strong>{t}</strong>
                        {selectedMovieObj
                          ? ` → ${formatEndTime(t, selectedMovieObj.duration)}`
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleTime(t)}
                        className="text-[#7F8EA3] hover:text-[#FF7578]"
                        aria-label={`Bỏ giờ ${t}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedTimes.length > 1 && (
              <label className="flex items-center gap-2 text-[11px] text-[#A6B4C8] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={skipConflicts}
                  onChange={(e) => setSkipConflicts(e.target.checked)}
                  className="rounded border-[#383F4E] bg-[#20242D] text-[#D13239]"
                />
                <span>Tự động bỏ qua các khung giờ bị trùng lịch trong phòng (xếp các suất hợp lệ)</span>
              </label>
            )}
          </div>
        )}

        {/* Existing Showtimes Hint for the Room on that Date */}
        {formData.studioId && formData.date && (
          <div className="p-3 rounded-[8px] bg-[#121721] border border-[#292E39] space-y-1.5">
            <span className="text-[11px] font-medium text-[#A6B4C8] block">
              Lịch đã có tại phòng này ngày {formData.date}:
            </span>
            {existingRoomSlots.length === 0 ? (
              <span className="text-[11px] text-emerald-400 block">
                Phòng đang trống hoàn toàn trong ngày này.
              </span>
            ) : (
              <div className="flex flex-wrap gap-1.5 tabular-nums">
                {existingRoomSlots.map((slot) => (
                  <span
                    key={slot._id}
                    className="px-2 py-0.5 rounded-[4px] bg-[#20242D] border border-[#292E39] text-[11px] text-[#A6B4C8]"
                  >
                    <strong className="text-[#F8FAFC]">
                      {slot.startTime}–{slot.endTime || '?'}
                    </strong>{' '}
                    ({slot.movieId?.title})
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Status toggle when editing */}
        {isEditing && (
          <label className="flex items-center gap-2.5 text-xs text-[#F8FAFC] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(formData.isActive)}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="rounded border-[#383F4E] bg-[#20242D] text-[#D13239]"
            />
            <span>Đang mở bán vé công khai (bỏ tích để tạm ngưng suất chiếu)</span>
          </label>
        )}

        <div className="pt-3 border-t border-[#292E39] flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[8px] text-xs font-medium bg-[#20242D] border border-[#383F4E] text-[#A6B4C8] hover:text-[#F8FAFC]"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={isSubmitting || (!isEditing && selectedTimes.length === 0)}
            className="px-5 py-2 rounded-[8px] text-xs font-semibold bg-[#D13239] hover:bg-[#DC3B42] disabled:opacity-50 text-white"
          >
            {isSubmitting
              ? 'Đang xử lý...'
              : isEditing
              ? 'Lưu thay đổi'
              : selectedTimes.length > 1
              ? `Xếp ${selectedTimes.length} suất chiếu`
              : 'Lưu suất chiếu'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
