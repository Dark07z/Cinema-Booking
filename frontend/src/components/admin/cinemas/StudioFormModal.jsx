import React from 'react';
import Modal from '../../common/Modal';
import { getRowRangeLabel, SCREEN_TYPE_OPTIONS } from '../../../constants/admin';

export default function StudioFormModal({
  isOpen,
  isEditing,
  form,
  onChange,
  cinemas = [],
  submitting,
  onClose,
  onSubmit,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Cập Nhật Phòng Chiếu' : 'Thêm Phòng Chiếu Mới'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Tên phòng chiếu *
            </label>
            <input
              type="text"
              placeholder="VD: Phòng Chiếu 1 (Laser)"
              value={form.name}
              onChange={(e) => onChange({ ...form, name: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Mã phòng chiếu (Unique) *
            </label>
            <input
              type="text"
              placeholder="STD-001"
              value={form.studioCode}
              onChange={(e) => onChange({ ...form, studioCode: e.target.value.toUpperCase() })}
              required
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs font-mono uppercase text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Thuộc rạp chiếu *
            </label>
            <select
              value={form.bioskopId}
              onChange={(e) => onChange({ ...form, bioskopId: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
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
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Định dạng màn chiếu *
            </label>
            <select
              value={form.screenType}
              onChange={(e) => onChange({ ...form, screenType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            >
              {SCREEN_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Số hàng ghế (1–26) *
            </label>
            <input
              type="number"
              min={1}
              max={26}
              value={form.rows}
              onChange={(e) => onChange({ ...form, rows: Number(e.target.value) })}
              required
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Số ghế mỗi hàng (2–30) *
            </label>
            <input
              type="number"
              min={2}
              max={30}
              value={form.seatsPerRow}
              onChange={(e) => onChange({ ...form, seatsPerRow: Number(e.target.value) })}
              required
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Trạng thái phòng chiếu *
            </label>
            <select
              value={form.status}
              onChange={(e) => onChange({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            >
              <option value="active">Hoạt động (Active)</option>
              <option value="maintenance">Đang bảo trì (Maintenance)</option>
              <option value="inactive">Ngừng hoạt động (Inactive)</option>
            </select>
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          Sức chứa dự kiến:{' '}
          <strong className="text-white">
            {(form.rows || 0) * (form.seatsPerRow || 0)} chỗ ngồi
          </strong>{' '}
          ({getRowRangeLabel(form.rows)}). Sau khi lưu phòng, hãy bấm nút tạo ghế nếu thay đổi quy mô hàng/ghế.
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white"
          >
            {submitting ? 'Đang lưu...' : 'Lưu Phòng Chiếu'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
