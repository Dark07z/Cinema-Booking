import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { showtimeApi } from '../api/showtimes';
import { cinemaApi } from '../api/cinemas';
import { Link, useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatDate, formatDuration } from '../utils/formatters';

const getAgeWarningText = (rating) => {
  switch (rating) {
    case 'T18':
      return 'Phim được phổ biến đến người xem từ đủ 18 tuổi trở lên (18+)';
    case 'T16':
      return 'Phim được phổ biến đến người xem từ đủ 16 tuổi trở lên (16+)';
    case 'T13':
      return 'Phim được phổ biến đến người xem từ đủ 13 tuổi trở lên (13+)';
    case 'K':
      return 'Phim được phổ biến đến người xem dưới 13 tuổi với điều kiện xem cùng cha, mẹ hoặc người giám hộ';
    default:
      return 'Phim được phép phổ biến đến người xem ở mọi độ tuổi (P)';
  }
};

export default function ShowtimesPage() {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedFormat, setSelectedFormat] = useState('');
  const [selectedCinema, setSelectedCinema] = useState('');

  const { data: cinemas = [] } = useQuery({
    queryKey: ['cinemas'],
    queryFn: () => cinemaApi.getCinemas(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['showtimes-all', { selectedDate, selectedFormat, selectedCinema }],
    queryFn: () =>
      showtimeApi.getAllShowtimes({
        date: selectedDate || undefined,
        format: selectedFormat || undefined,
        bioskop: selectedCinema || undefined,
        limit: 100,
      }),
  });

  const showtimes = data?.data || [];

  const moviesMap = {};
  showtimes.forEach((st) => {
    const movie = st.movieId;
    if (!movie) return;

    if (!moviesMap[movie._id]) {
      moviesMap[movie._id] = {
        movie,
        cinemas: {},
      };
    }

    const cName = st.bioskopId?.name || 'PTIT Cinema';
    if (!moviesMap[movie._id].cinemas[cName]) {
      moviesMap[movie._id].cinemas[cName] = [];
    }
    moviesMap[movie._id].cinemas[cName].push(st);
  });

  const nextDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">

      {/* Date Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 pb-4 mb-6">
        {nextDays.map((dateStr) => {
          const isSelected = dateStr === selectedDate;
          const dateObj = new Date(dateStr);
          const day = String(dateObj.getDate()).padStart(2, '0');
          const month = String(dateObj.getMonth() + 1).padStart(2, '0');
          const year = dateObj.getFullYear();

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => setSelectedDate(dateStr)}
              className={`px-6 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
                isSelected
                  ? 'bg-brand border-brand text-white font-bold shadow-md shadow-rose-600/20 hover:bg-brand-hover'
                  : 'bg-[#1a1d24] border-border-strong/60 text-white hover:bg-[#222630] hover:border-slate-500'
              }`}
            >
              {`${day}-${month}-${year}`}
            </button>
          );
        })}
      </div>

      {/* Filter Row */}
      <div className="bg-surface p-4 border border-[#1E2430] rounded-2xl mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-center">
          {/* Format */}
          <div>
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-ink focus:outline-none transition-colors"
            >
              <option value="">Tất cả định dạng</option>
              <option value="2D">2D Tiêu chuẩn</option>
              <option value="3D">3D Kỹ thuật số</option>
              <option value="IMAX">IMAX Đại cảnh</option>
              <option value="4DX">4DX Chuyển động</option>
            </select>
          </div>

          {/* Cinema */}
          <div>
            <select
              value={selectedCinema}
              onChange={(e) => setSelectedCinema(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-ink focus:outline-none transition-colors"
            >
              <option value="">Tất cả cụm rạp</option>
              {cinemas.map((c) => (
                <option key={c._id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Count */}
          <div className="sm:col-span-2 lg:col-span-1 flex lg:justify-end px-2">
            <span className="text-sm text-ink-muted">
              Tìm thấy <strong className="text-white font-semibold">{showtimes.length}</strong> suất chiếu
            </span>
          </div>
        </div>
      </div>

      {/* Showtimes List */}
      {isLoading ? (
        <LoadingSpinner text="Đang tải danh sách suất chiếu..." />
      ) : Object.keys(moviesMap).length === 0 ? (
        <div className="text-center py-20 bg-surface/40 rounded-3xl border border-slate-800 text-slate-400 text-sm">
          Không có suất chiếu nào phù hợp với bộ lọc trong ngày đã chọn.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.values(moviesMap).map(({ movie, cinemas }) => {
            const allSlots = Object.values(cinemas)
              .flat()
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            const formats = [...new Set(allSlots.map((s) => s.format).filter(Boolean))];
            const formatBadge = formats.length > 0 ? formats.join('/') : '2D';

            const genreText = Array.isArray(movie.genre)
              ? movie.genre.join(', ')
              : movie.genre || 'Phim chiếu rạp';

            return (
              <div
                key={movie._id}
                className="bg-surface border border-slate-800/90 hover:border-slate-700 rounded-2xl overflow-hidden flex flex-col sm:flex-row transition-colors"
              >
                <Link
                  to={`/movies/${movie._id}`}
                  className="w-full sm:w-48 md:w-52 aspect-[2/3] sm:aspect-auto shrink-0 bg-slate-900 overflow-hidden block"
                >
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </Link>
                <div className="flex-1 p-5 flex flex-col justify-between relative">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                        <span>{genreText}</span>
                        <span>{movie.duration ? `${movie.duration} phút` : formatDuration(movie.duration)}</span>
                      </div>

                      <span className="shrink-0 px-2.5 py-1 rounded-md border border-slate-600 text-xs font-semibold text-slate-200">
                        {formatBadge}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-white uppercase tracking-tight leading-snug mb-2">
                      <Link
                        to={`/movies/${movie._id}`}
                        className="hover:text-rose-400 transition-colors"
                      >
                        {movie.title}
                        {movie.ageRating ? ` - ${movie.ageRating}` : ''}
                      </Link>
                    </h3>
                    <div className="space-y-1 text-xs sm:text-sm text-slate-300 mb-2">
                      {movie.country && (
                        <p>
                          <span className="text-slate-400">Xuất xứ: </span>
                          {movie.country}
                        </p>
                      )}
                      {movie.releaseDate && (
                        <p>
                          <span className="text-slate-400">Khởi chiếu: </span>
                          {formatDate(movie.releaseDate)}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-[#F45B5B] leading-relaxed mb-4">
                      {getAgeWarningText(movie.ageRating)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-white mb-2.5">
                      Lịch chiếu
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {allSlots.map((slot) => (
                        <button
                          key={slot._id}
                          type="button"
                          onClick={() => navigate(`/booking/${slot._id}`)}
                          title={`${slot.bioskopId?.name || 'PTIT'} • ${slot.studioId?.name || 'Phòng'} (${slot.format})`}
                          className="px-3.5 py-1.5 rounded-lg bg-[#161B24] hover:bg-rose-600 border border-slate-700 hover:border-rose-500 text-xs sm:text-sm font-semibold text-white transition-colors"
                        >
                          {slot.startTime}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
