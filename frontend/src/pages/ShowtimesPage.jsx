import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { showtimeApi } from '../api/showtimes';
import { cinemaApi } from '../api/cinemas';
import { MapPin } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AgeBadge from '../components/common/AgeBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatCurrency, formatDuration } from '../utils/formatters';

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
                  ? 'bg-rose-600 border-rose-500 text-white font-bold shadow-md shadow-rose-600/20 hover:bg-rose-500'
                  : 'bg-[#1a1d24] border-slate-700/60 text-white hover:bg-[#222630] hover:border-slate-500'
              }`}
            >
              {`${day}-${month}-${year}`}
            </button>
          );
        })}
      </div>

      {/* Filter Row */}
      <div className="bg-[#12161E] p-4 border border-[#1E2430] rounded-2xl mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-center">
          {/* Format */}
          <div>
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-slate-200 focus:outline-none transition-colors"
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
              className="w-full px-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-slate-200 focus:outline-none transition-colors"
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
            <span className="text-sm text-slate-400">
              Tìm thấy <strong className="text-white font-semibold">{showtimes.length}</strong> suất chiếu
            </span>
          </div>
        </div>
      </div>

      {/* Showtimes List */}
      {isLoading ? (
        <LoadingSpinner text="Đang tải danh sách suất chiếu..." />
      ) : Object.keys(moviesMap).length === 0 ? (
        <div className="text-center py-20 bg-[#121826]/40 rounded-3xl border border-slate-800 text-slate-400 text-sm">
          Không có suất chiếu nào phù hợp với bộ lọc trong ngày đã chọn.
        </div>
      ) : (
        <div className="space-y-6">
          {Object.values(moviesMap).map(({ movie, cinemas }) => (
            <div
              key={movie._id}
              className="bg-[#121826] border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row gap-6 items-start"
            >
              {/* Poster */}
              <div className="w-28 sm:w-36 aspect-[2/3] rounded-2xl overflow-hidden bg-slate-900 shrink-0 border border-slate-700 shadow-md">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Movie info & Showtimes */}
              <div className="flex-1 space-y-4 w-full">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <AgeBadge rating={movie.ageRating} />
                    <span className="text-xs text-slate-400 font-medium">
                      ⏱ {formatDuration(movie.duration)}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-white hover:text-rose-400 transition-colors">
                    <Link to={`/movies/${movie._id}`}>{movie.title}</Link>
                  </h3>
                  {movie.originalTitle && (
                    <p className="text-xs text-slate-400 italic">{movie.originalTitle}</p>
                  )}
                </div>

                {/* Cinemas and slots */}
                <div className="space-y-4 pt-2 border-t border-slate-800/80">
                  {Object.entries(cinemas).map(([cinemaName, slots]) => (
                    <div key={cinemaName} className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-rose-500" />
                        <span>{cinemaName}</span>
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        {slots.map((slot) => (
                          <button
                            key={slot._id}
                            onClick={() => navigate(`/booking/${slot._id}`)}
                            className="px-4 py-2 rounded-xl bg-[#172033] hover:bg-rose-600 border border-slate-700/80 hover:border-rose-500 text-white transition-all flex flex-col items-center group"
                          >
                            <span className="font-extrabold text-sm">{slot.startTime}</span>
                            <span className="text-[10px] text-slate-400 group-hover:text-rose-100">
                              {slot.format} • {slot.studioId?.name || 'Phòng'}
                            </span>
                            <span className="text-[10px] font-bold text-amber-400 group-hover:text-amber-200">
                              {formatCurrency(slot.basePrice)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
