import React from 'react';
import Modal from '../../common/Modal';

export default function CinemaFormModal({
  isOpen,
  isEditing,
  form,
  onChange,
  locations = [],
  submitting,
  onClose,
  onSubmit,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Cập Nhật Thông Tin Rạp' : 'Thêm Rạp Chiếu Phim Mới'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Tên rạp chiếu *
          </label>
          <input
            type="text"
            placeholder="VD: NCC Vincom Center, Rạp Quốc Gia Láng Hạ..."
            value={form.name}
            onChange={(e) => onChange({ ...form, name: e.target.value })}
            required
            className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Địa chỉ rạp *
          </label>
          <input
            type="text"
            placeholder="Số nhà, đường, quận..."
            value={form.address}
            onChange={(e) => onChange({ ...form, address: e.target.value })}
            required
            className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Thành phố / Địa điểm *
            </label>
            <select
              value={form.locationId}
              onChange={(e) => onChange({ ...form, locationId: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              <option value="">-- Chọn thành phố --</option>
              {locations.map((loc) => (
                <option key={loc._id} value={loc._id}>
                  {loc.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Hotline rạp
            </label>
            <input
              type="text"
              placeholder="VD: 1900 1234"
              value={form.hotline}
              onChange={(e) => onChange({ ...form, hotline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Giờ mở cửa
            </label>
            <input
              type="text"
              placeholder="08:00 - 23:00"
              value={form.operatingHours}
              onChange={(e) => onChange({ ...form, operatingHours: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <label className="flex items-center gap-2 pt-4 cursor-pointer text-xs text-slate-200">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => onChange({ ...form, isActive: e.target.checked })}
              className="w-4 h-4 accent-rose-600 rounded"
            />
            <span>Rạp đang hoạt động</span>
          </label>
        </div>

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
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white"
          >
            {submitting ? 'Đang lưu...' : 'Lưu Rạp'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
