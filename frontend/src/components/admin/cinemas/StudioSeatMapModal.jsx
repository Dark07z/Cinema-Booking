import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cinemaApi } from '../../../api/cinemas';
import Modal from '../../common/Modal';
import LoadingSpinner from '../../common/LoadingSpinner';
import { Wrench } from 'lucide-react';
import toast from 'react-hot-toast';

const TYPE_STYLE = {
  standard: 'bg-[#182133] border-slate-700 text-slate-200 hover:border-slate-400',
  vip: 'bg-amber-950/35 border-amber-500/50 text-amber-300 hover:border-amber-400',
  couple: 'bg-pink-950/35 border-pink-500/50 text-pink-300 hover:border-pink-400',
};

export default function StudioSeatMapModal({ studio, isOpen, onClose }) {
  const queryClient = useQueryClient();
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-studio-seats', studio?._id],
    queryFn: () => cinemaApi.getSeatsByStudio(studio._id, { includeInactive: true }),
    enabled: Boolean(isOpen && studio?._id),
  });

  const seats = useMemo(() => data?.data || [], [data?.data]);

  const { sortedRows, rowMap } = useMemo(() => {
    const map = {};
    for (const seat of seats) {
      if (!map[seat.row]) map[seat.row] = [];
      map[seat.row].push(seat);
    }
    const keys = Object.keys(map).sort();
    for (const k of keys) {
      map[k].sort((a, b) => a.number - b.number);
    }
    return { sortedRows: keys, rowMap: map };
  }, [seats]);

  const stats = useMemo(() => {
    const total = seats.length;
    const inactive = seats.filter((s) => !s.isActive).length;
    const capacity = seats
      .filter((s) => s.isActive)
      .reduce((sum, s) => sum + (s.seatType === 'couple' ? 2 : 1), 0);
    return { total, inactive, capacity };
  }, [seats]);

  const handleUpdateSeat = async (seat, patch) => {
    setSaving(true);
    try {
      const res = await cinemaApi.updateSeat(seat._id, patch);
      toast.success(res.message || `Đã cập nhật ghế ${seat.code}`);
      if (res.data) {
        setSelectedSeat(res.data);
      }
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['admin-studios'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật ghế.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setSelectedSeat(null);
        onClose();
      }}
      title={`Sơ Đồ Ghế — ${studio?.name || ''} (${studio?.studioCode || ''})`}
      maxWidth="max-w-4xl"
    >
      {isLoading ? (
        <LoadingSpinner text="Đang tải sơ đồ ghế..." />
      ) : seats.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-400 space-y-2">
          <p className="text-sm font-semibold text-white">Phòng chiếu này chưa có ghế nào.</p>
          <p>Hãy đóng cửa sổ và bấm &quot;+ Ghế Đôi&quot; hoặc &quot;Toàn Ghế Đơn&quot; để khởi tạo sơ đồ ghế.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Stats */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-[#121826] border border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-slate-300">
                Tổng ghế vật lý: <strong className="text-white">{stats.total}</strong>
              </span>
              <span className="text-slate-300">
                Sức chứa khả dụng: <strong className="text-emerald-400">{stats.capacity} chỗ</strong>
              </span>
              <span className="text-slate-300">
                Đang bảo trì: <strong className="text-rose-400">{stats.inactive} ghế</strong>
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Nhấp vào từng ghế để đổi loại hoặc bật/tắt bảo trì
            </span>
          </div>

          {/* Seat Grid */}
          <div className="bg-[#0b0f19] border border-slate-800 rounded-2xl p-4 sm:p-6 overflow-x-auto">
            <div className="w-3/4 mx-auto h-1.5 bg-gradient-to-r from-transparent via-rose-500 to-transparent rounded-full mb-5" />

            <div className="flex flex-col gap-2 min-w-max items-center">
              {sortedRows.map((rowKey) => (
                <div key={rowKey} className="flex items-center gap-2">
                  <span className="w-5 text-[11px] font-bold text-slate-400 text-center">{rowKey}</span>

                  <div className="flex items-center gap-1.5">
                    {rowMap[rowKey].map((seat) => {
                      const isCouple = seat.seatType === 'couple' && seat.code?.includes('-');
                      const isSelected = selectedSeat?._id === seat._id;

                      return (
                        <button
                          key={seat._id}
                          type="button"
                          onClick={() => setSelectedSeat(seat)}
                          title={`${seat.code} • ${seat.seatType.toUpperCase()} • x${seat.priceMultiplier} • ${
                            seat.isActive ? 'Đang hoạt động' : 'Đang bảo trì'
                          }`}
                          className={`${isCouple ? 'w-14' : 'w-7'} h-7 rounded-md border text-[10px] font-bold flex items-center justify-center transition-all ${
                            !seat.isActive
                              ? 'bg-rose-950/30 border-dashed border-rose-500/60 text-rose-300 opacity-75'
                              : TYPE_STYLE[seat.seatType] || TYPE_STYLE.standard
                          } ${isSelected ? 'ring-2 ring-sky-400 scale-110' : ''}`}
                        >
                          {!seat.isActive ? (
                            <Wrench className="w-3 h-3 text-rose-400" />
                          ) : isCouple ? (
                            seat.code
                          ) : (
                            seat.number
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <span className="w-5 text-[11px] font-bold text-slate-400 text-center">{rowKey}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Selected Seat Inspector */}
          {selectedSeat && (
            <div className="p-4 rounded-2xl bg-[#121826] border border-sky-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div>
                <p className="text-white font-bold text-sm">
                  Ghế đang chọn: <span className="font-mono text-amber-400">{selectedSeat.code}</span>
                </p>
                <p className="text-slate-400 mt-0.5">
                  Loại: <strong className="uppercase text-white">{selectedSeat.seatType}</strong> • Hệ số giá:{' '}
                  <strong className="text-white">x{selectedSeat.priceMultiplier}</strong> • Trạng thái:{' '}
                  <strong className={selectedSeat.isActive ? 'text-emerald-400' : 'text-rose-400'}>
                    {selectedSeat.isActive ? 'Hoạt động' : 'Đang bảo trì (Khóa đặt)'}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  disabled={saving}
                  value={selectedSeat.seatType}
                  onChange={(e) => handleUpdateSeat(selectedSeat, { seatType: e.target.value })}
                  className="px-2.5 py-1.5 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="standard">Ghế Thường (x1.0)</option>
                  <option value="vip">Ghế VIP (x1.5)</option>
                  <option value="couple">Ghế Đôi (x2.0)</option>
                </select>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateSeat(selectedSeat, { isActive: !selectedSeat.isActive })}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${
                    selectedSeat.isActive
                      ? 'bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {selectedSeat.isActive ? 'Khóa Bảo Trì Ghế' : 'Mở Hoạt Động Lại'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
