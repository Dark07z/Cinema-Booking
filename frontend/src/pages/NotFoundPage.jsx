import { Link } from 'react-router-dom';
import { Film, Home, Ticket } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-6xl sm:text-7xl font-extrabold tracking-tight text-rose-500">
            404
          </h1>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Suất Chiếu Này Không Tồn Tại!
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
            Trang bạn đang tìm kiếm có thể đã kết thúc suất chiếu, bị xóa hoặc đường dẫn URL không chính xác.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <Link
            to="/"
            className="px-6 py-3 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 transition-all flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Về Trang Chủ</span>
          </Link>
          <Link
            to="/movies"
            className="px-6 py-3 rounded-xl font-semibold text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center gap-2"
          >
            <Ticket className="w-4 h-4" />
            <span>Xem Phim Đang Chiếu</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
