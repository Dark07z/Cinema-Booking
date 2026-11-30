import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { movieApi } from '../api/movies';
import { Search, Calendar, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import AgeBadge from '../components/common/AgeBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatDuration, formatDate } from '../utils/formatters';

export default function MoviesPage() {
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const [status, setStatus] = useState('');
  const [ageRating, setAgeRating] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['movies', { search, genre, status, ageRating, page }],
    queryFn: () =>
      movieApi.getMovies({
        search: search || undefined,
        genre: genre || undefined,
        status: status || undefined,
        ageRating: ageRating || undefined,
        page,
        limit: 12,
      }),
    keepPreviousData: true,
  });
  const { data: allMoviesData } = useQuery({
    queryKey: ['movies', 'all-genres'],
    queryFn: () => movieApi.getMovies({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const movies = data?.data || [];
  const totalPages = data?.totalPages || 1;

  const genresList = [
    ...new Set(
      (allMoviesData?.data || []).flatMap((m) =>
        Array.isArray(m.genre) ? m.genre : m.genre ? m.genre.split(',').map((g) => g.trim()) : []
      )
    ),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      {/* Page Header */}
      <div className="bg-[#12161E] p-4 border border-[#1E2430] rounded-2xl mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên phim..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none transition-colors"
            />
          </div>

          {/* Genre */}
          <div>
            <select
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                setPage(1);
              }}
              className="w-full px-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-slate-200 focus:outline-none transition-colors"
            >
              <option value=""> Tất cả thể loại </option>
              {genresList.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-slate-200 focus:outline-none transition-colors"
            >
              <option value=""> Trạng thái chiếu </option>
              <option value="now_showing">Phim đang chiếu</option>
              <option value="coming_soon">Phim sắp chiếu</option>
              <option value="ended">Đã ngừng chiếu</option>
            </select>
          </div>

          {/* Age Rating */}
          <div>
            <select
              value={ageRating}
              onChange={(e) => {
                setAgeRating(e.target.value);
                setPage(1);
              }}
              className="w-full px-3.5 py-2.5 bg-[#161B24] border border-[#2A3241] focus:border-[#FF6B63] rounded-xl text-sm text-slate-200 focus:outline-none transition-colors"
            >
              <option value=""> Độ tuổi khán giả </option>
              <option value="P">P - Khán giả mọi lứa tuổi</option>
              <option value="T13">T13 - Cấm dưới 13 tuổi</option>
              <option value="T16">T16 - Cấm dưới 16 tuổi</option>
              <option value="T18">T18 - Cấm dưới 18 tuổi</option>
              <option value="C">C - Không được phép chiếu</option>
            </select>
          </div>
        </div>
      </div>

      {/* Movies Grid */}
      {isLoading ? (
        <LoadingSpinner text="Đang tải danh sách phim..." />
      ) : movies.length === 0 ? (
        <div className="text-center py-20 bg-[#121826]/40 rounded-2xl border border-slate-800">
          <p className="text-slate-400 text-sm mb-3">Không tìm thấy bộ phim nào phù hợp.</p>
          <button
            onClick={() => {
              setSearch('');
              setGenre('');
              setStatus('');
              setAgeRating('');
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 transition-colors"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {movies.map((movie) => (
              <Link
                key={movie._id || movie.id}
                to={`/movies/${movie._id || movie.id}`}
                className="group bg-[#131926] border border-slate-800/80 hover:border-rose-500/50 rounded-2xl overflow-hidden shadow-lg transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
              >
                <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute top-2.5 left-2.5 z-10">
                    <AgeBadge rating={movie.ageRating} />
                  </div>
                  <div className="absolute top-2.5 right-2.5 z-10">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-black/60 backdrop-blur-md text-amber-300 border border-amber-400/30">
                      {movie.status === 'now_showing' ? 'Đang Chiếu' : 'Sắp Chiếu'}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between">
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-white group-hover:text-rose-400 transition-colors line-clamp-1">
                      {movie.title}
                    </h3>
                    <div className="text-xs text-slate-400 space-y-1 my-2">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatDuration(movie.duration)}</span>
                      </div>
                      {movie.releaseDate && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDate(movie.releaseDate)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 truncate max-w-[120px]">
                      {Array.isArray(movie.genre) ? movie.genre.join(', ') : movie.genre}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#121826] border border-slate-800 disabled:opacity-40 hover:bg-slate-800 text-slate-200 transition-colors"
              >
                Trang trước
              </button>
              <span className="text-xs text-slate-400 px-3">
                Trang <span className="font-bold text-white">{page}</span> / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#121826] border border-slate-800 disabled:opacity-40 hover:bg-slate-800 text-slate-200 transition-colors"
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
