import React, { useState } from 'react';
import { FileJson, CheckCircle2, AlertCircle } from 'lucide-react';
import Modal from '../../common/Modal';
import { movieApi } from '../../../api/movies';
import toast from 'react-hot-toast';

const SAMPLE_JSON = `[
  {
    "title": "PHIM MẪU NCC",
    "originalTitle": "SAMPLE MOVIE",
    "genre": ["Hành động", "Phiêu lưu"],
    "duration": 115,
    "director": "Đạo diễn A",
    "cast": ["Diễn viên 1", "Diễn viên 2"],
    "country": "Việt Nam",
    "language": "Tiếng Việt",
    "ageRating": "T13",
    "poster": "https://example.com/poster.jpg",
    "backgroundImage": "https://example.com/banner.jpg",
    "trailer": "",
    "description": "Mô tả ngắn gọn nội dung phim.",
    "status": "coming_soon",
    "releaseDate": "2026-12-15"
  }
]`;

export default function MovieBulkImportModal({ isOpen, onClose, onSuccess }) {
  const [jsonText, setJsonText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const handleImport = async (e) => {
    e.preventDefault();
    setResult(null);

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      toast.error('JSON không hợp lệ. Vui lòng kiểm tra dấu ngoặc và dấu phẩy.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await movieApi.bulkImportMovies(parsed);
      setResult(res);
      toast.success(res.message || 'Import phim thành công!');
      onSuccess?.();
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) {
        setResult(data);
      }
      toast.error(data?.message || 'Import thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Import nhanh phim từ JSON" maxWidth="max-w-2xl">
      <form onSubmit={handleImport} className="space-y-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#A6B4C8]">
          <span>Dán 1 object JSON hoặc mảng nhiều phim (tối đa 50 phim/lần).</span>
          <button
            type="button"
            onClick={() => setJsonText(SAMPLE_JSON)}
            className="px-2.5 py-1 rounded-[6px] bg-[#20242D] border border-[#383F4E] text-[#EB5E60] hover:bg-[#292E39] inline-flex items-center gap-1.5 font-medium"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Chèn JSON mẫu</span>
          </button>
        </div>

        <textarea
          rows="12"
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder='[ { "title": "...", "genre": ["Hành động"], "duration": 120, ... } ]'
          required
          className="w-full p-3 rounded-[8px] bg-[#10141B] border border-[#292E39] text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
        />

        {result && (
          <div className="p-3.5 rounded-[8px] bg-[#10141B] border border-[#292E39] space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#F8FAFC]">
              {result.createdCount > 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#FF7578]" />
              )}
              <span>
                Thành công: <strong className="text-emerald-400">{result.createdCount || 0}</strong> • Lỗi:{' '}
                <strong className="text-[#FF7578]">{result.failedCount || 0}</strong>
              </span>
            </div>

            {Array.isArray(result.errors) && result.errors.length > 0 && (
              <ul className="space-y-1 text-[11px] text-[#FF7578] max-h-28 overflow-y-auto pl-5 list-disc">
                {result.errors.map((errItem, i) => (
                  <li key={i}>
                    <strong>{errItem.title}</strong>: {errItem.message}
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
            className="px-5 py-2 rounded-[8px] text-xs font-semibold bg-[#D13239] hover:bg-[#DC3B42] disabled:opacity-50 text-white"
          >
            {submitting ? 'Đang import...' : 'Thực hiện Import'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
