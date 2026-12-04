import React, { useState } from 'react';
import { Copy, CheckCircle2, AlertCircle } from 'lucide-react';
import Modal from '../../common/Modal';
import { showtimeApi } from '../../../api/showtimes';
import toast from 'react-hot-toast';

function getVnDateStr(offsetDays = 0) {
  return new Date(Date.now() + 7 * 60 * 60 * 1000 + offsetDays * 86400000)
    .toISOString()
    .slice(0, 10);
}

export default function CopyScheduleModal({ isOpen, onClose, cinemas = [], onSuccess }) {
  const [sourceDate, setSourceDate] = useState(() => getVnDateStr(0));
  const [targetDate, setTargetDate] = useState(() => getVnDateStr(1));
  const [bioskopId, setBioskopId] = useState('all');
  const [autoWeekendMultiplier, setAutoWeekendMultiplier] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResult(null);

    if (sourceDate === targetDate) {
      toast.error('Ngày đích phải khác ngày nguồn.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await showtimeApi.copyDayShowtimes({
        sourceDate,
        targetDate,
        bioskopId,
        autoWeekendMultiplier,
      });
      setResult(res);
      toast.success(res.message || 'Sao chép lịch chiếu thành công!');
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể sao chép lịch chiếu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Sao chép lịch chiếu sang ngày khác" maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-[#A6B4C8] leading-relaxed">
          Toàn bộ suất chiếu đang hoạt động của ngày nguồn sẽ được nhân bản sang ngày đích (tự động bỏ qua các suất bị trùng khung giờ tại phòng).
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Ngày nguồn (mẫu) *</label>
            <input
              type="date"
              value={sourceDate}
              onChange={(e) => setSourceDate(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Ngày đích (sao chép tới) *</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Áp dụng cho rạp</label>
          <select
            value={bioskopId}
            onChange={(e) => setBioskopId(e.target.value)}
            className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="all">Tất cả cụm rạp</option>
            {cinemas.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#A6B4C8] cursor-pointer">
          <input
            type="checkbox"
            checked={autoWeekendMultiplier}
            onChange={(e) => setAutoWeekendMultiplier(e.target.checked)}
            className="rounded border-[#383F4E] bg-[#20242D] text-[#D13239]"
          />
          <span>Tự động áp dụng hệ số cuối tuần (T6–CN x1.2, T2–T5 x1.0) theo ngày đích</span>
        </label>

        {result && (
          <div className="p-3.5 rounded-[8px] bg-[#10141B] border border-[#292E39] space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#F8FAFC]">
              {result.copiedCount > 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-400" />
              )}
              <span>
                Đã sao chép <strong className="text-emerald-400">{result.copiedCount}</strong> suất • Bỏ qua trùng:{' '}
                <strong className="text-amber-400">{result.skippedCount}</strong>
              </span>
            </div>

            {Array.isArray(result.skipped) && result.skipped.length > 0 && (
              <ul className="space-y-1 text-[11px] text-[#A6B4C8] max-h-24 overflow-y-auto pl-5 list-disc">
                {result.skipped.map((item, idx) => (
                  <li key={idx}>
                    {item.startTime} ({item.movieTitle}): {item.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-[#292E39] flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[8px] text-xs font-medium bg-[#20242D] border border-[#383F4E] text-[#A6B4C8] hover:text-[#F8FAFC]"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-[8px] text-xs font-semibold bg-[#D13239] hover:bg-[#DC3B42] disabled:opacity-50 text-white inline-flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{submitting ? 'Đang sao chép...' : 'Sao chép lịch'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
