import React, { useState } from 'react';
import { Film, Image as ImageIcon, ExternalLink } from 'lucide-react';
import Modal from '../../common/Modal';

const GENRE_SUGGESTIONS = [
  'Hành động',
  'Phiêu lưu',
  'Hoạt hình',
  'Hài',
  'Kinh dị',
  'Tâm lý',
  'Tình cảm',
  'Khoa học viễn tưởng',
  'Lịch sử',
  'Giật gân',
];

function parseGenres(rawGenre) {
  return String(rawGenre || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function MovieFormModal({
  isOpen,
  onClose,
  editingMovie,
  formData,
  setFormData,
  onSubmit,
  isSubmitting = false,
}) {
  const [failedPosterUrl, setFailedPosterUrl] = useState(null);
  const [failedBgUrl, setFailedBgUrl] = useState(null);

  const posterError = Boolean(formData.poster && failedPosterUrl === formData.poster);
  const activeBgSrc = formData.backgroundImage || formData.poster;
  const bgError = Boolean(activeBgSrc && failedBgUrl === activeBgSrc);

  const selectedGenres = parseGenres(formData.genre);

  const handleToggleGenre = (genreName) => {
    const exists = selectedGenres.some((g) => g.toLowerCase() === genreName.toLowerCase());
    const next = exists
      ? selectedGenres.filter((g) => g.toLowerCase() !== genreName.toLowerCase())
      : [...selectedGenres, genreName];
    setFormData({ ...formData, genre: next.join(', ') });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingMovie ? `Cập nhật phim: ${editingMovie.title}` : 'Thêm phim mới vào hệ thống'}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={onSubmit} className="space-y-5">
        {/* Live Media Preview Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 p-3.5 rounded-[8px] bg-[#10141B] border border-[#292E39]">
          <div className="sm:col-span-3 flex flex-col items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#7F8EA3] self-start">
              Xem trước Poster (2:3)
            </span>
            <div className="w-24 aspect-[2/3] rounded-[6px] bg-[#151B26] border border-[#292E39] overflow-hidden flex items-center justify-center">
              {formData.poster && !posterError ? (
                <img
                  src={formData.poster}
                  alt="Poster preview"
                  onError={() => setFailedPosterUrl(formData.poster)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Film className="w-6 h-6 text-[#7F8EA3]" />
              )}
            </div>
          </div>

          <div className="sm:col-span-9 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#7F8EA3]">
                Xem trước Ảnh nền Banner (16:9)
              </span>
              {formData.trailer && (
                <a
                  href={formData.trailer}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-[#EB5E60] hover:underline inline-flex items-center gap-1"
                >
                  <span>Mở Trailer</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <div className="w-full h-36 rounded-[6px] bg-[#151B26] border border-[#292E39] overflow-hidden flex items-center justify-center">
              {activeBgSrc && !bgError ? (
                <img
                  src={activeBgSrc}
                  alt="Banner preview"
                  onError={() => setFailedBgUrl(activeBgSrc)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-[#7F8EA3] space-y-1">
                  <ImageIcon className="w-6 h-6 mx-auto" />
                  <span className="text-[11px] block">Chưa có ảnh nền banner</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Core Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Tiêu đề phim (Tiếng Việt) *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="VD: Địa Đạo: Mặt Trời Trong Bóng Tối"
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Tiêu đề gốc (Tiếng Anh / Gốc)
            </label>
            <input
              type="text"
              value={formData.originalTitle}
              onChange={(e) => setFormData({ ...formData, originalTitle: e.target.value })}
              placeholder="VD: Tunnel: Sun in the Dark"
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Thời lượng (phút) *
            </label>
            <input
              type="number"
              min="1"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Ngày khởi chiếu
            </label>
            <input
              type="date"
              value={formData.releaseDate}
              onChange={(e) => setFormData({ ...formData, releaseDate: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Phân loại độ tuổi (Chuẩn VN) *
            </label>
            <select
              value={formData.ageRating}
              onChange={(e) => setFormData({ ...formData, ageRating: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            >
              <option value="P">P - Khán giả mọi lứa tuổi</option>
              <option value="T13">T13 - Cấm dưới 13 tuổi</option>
              <option value="T16">T16 - Cấm dưới 16 tuổi</option>
              <option value="T18">T18 - Cấm dưới 18 tuổi</option>
              <option value="C">C - Không được phép chiếu</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Trạng thái chiếu *
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            >
              <option value="now_showing">Đang chiếu (Now Showing)</option>
              <option value="coming_soon">Sắp chiếu (Coming Soon)</option>
              <option value="ended">Đã dừng chiếu (Ended)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Quốc gia</label>
            <input
              type="text"
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              placeholder="VD: Việt Nam, Mỹ, Hàn Quốc..."
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Ngôn ngữ</label>
            <input
              type="text"
              value={formData.language}
              onChange={(e) => setFormData({ ...formData, language: e.target.value })}
              placeholder="VD: Tiếng Anh (Phụ đề Tiếng Việt)"
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">Đạo diễn</label>
            <input
              type="text"
              value={formData.director}
              onChange={(e) => setFormData({ ...formData, director: e.target.value })}
              placeholder="VD: Bùi Thạc Chuyên"
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              Diễn viên (phân cách bằng dấu phẩy)
            </label>
            <input
              type="text"
              value={formData.cast}
              onChange={(e) => setFormData({ ...formData, cast: e.target.value })}
              placeholder="VD: Thái Hòa, Quang Tuấn, Hồ Thu Anh"
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>
        </div>

        {/* Genres with Quick Tag Chips */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#A6B4C8]">
            Thể loại (nhập hoặc bấm chọn nhanh) *
          </label>
          <input
            type="text"
            placeholder="Hành động, Khoa học viễn tưởng..."
            value={formData.genre}
            onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
            required
            className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          />
          <div className="flex flex-wrap gap-1.5">
            {GENRE_SUGGESTIONS.map((g) => {
              const active = selectedGenres.some((sg) => sg.toLowerCase() === g.toLowerCase());
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleToggleGenre(g)}
                  className={`px-2 py-1 rounded-[4px] text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-[#D13239] border-[#D13239] text-white'
                      : 'bg-[#151B26] border-[#292E39] text-[#A6B4C8] hover:border-[#383F4E] hover:text-[#F8FAFC]'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {/* Media URLs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              URL Poster (Hình dọc 2:3) *
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={formData.poster}
              onChange={(e) => setFormData({ ...formData, poster: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              URL Ảnh nền Banner (16:9)
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={formData.backgroundImage}
              onChange={(e) => setFormData({ ...formData, backgroundImage: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
              URL Trailer YouTube
            </label>
            <input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={formData.trailer}
              onChange={(e) => setFormData({ ...formData, trailer: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-[#A6B4C8] mb-1">
            Tóm tắt nội dung phim
          </label>
          <textarea
            rows="3"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          />
        </div>

        {/* Featured Toggle */}
        <label className="flex items-center gap-2.5 p-3 rounded-[8px] bg-[#10141B] border border-[#292E39] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={Boolean(formData.isFeatured)}
            onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
            className="w-4 h-4 rounded accent-[#D13239] cursor-pointer"
          />
          <div>
            <span className="text-xs font-medium text-[#F8FAFC] block">
              Phim nổi bật (Hiển thị Banner trang chủ)
            </span>
            <span className="text-[11px] text-[#7F8EA3]">
              Ưu tiên xuất hiện trên slider hero trang chủ dành cho khách hàng.
            </span>
          </div>
        </label>

        <div className="pt-3 border-t border-[#292E39] flex justify-end gap-2.5"></div>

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
            disabled={isSubmitting}
            className="px-5 py-2 rounded-[8px] text-xs font-semibold bg-[#D13239] hover:bg-[#DC3B42] disabled:opacity-50 text-white"
          >
            {isSubmitting ? 'Đang lưu...' : editingMovie ? 'Lưu thay đổi' : 'Thêm phim'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
