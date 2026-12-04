import React from 'react';
import Modal from '../../common/Modal';

export default function LocationFormModal({
  isOpen,
  isEditing,
  form,
  onChange,
  submitting,
  onClose,
  onSubmit,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Cập Nhật Địa Điểm' : 'Thêm Thành Phố / Địa Điểm'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Tên thành phố *
          </label>
          <input
            type="text"
            placeholder="VD: Hà Nội, TP. Hồ Chí Minh, Đà Nẵng..."
            value={form.city}
            onChange={(e) => onChange({ city: e.target.value })}
            required
            className="w-full px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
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
            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white"
          >
            {submitting ? 'Đang lưu...' : 'Lưu Địa Điểm'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
