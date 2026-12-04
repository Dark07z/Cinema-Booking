import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  CalendarPlus,
  FileJson,
  Film,
  RotateCcw,
  AlertCircle,
  Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { movieApi } from '../../api/movies';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AgeBadge from '../../components/common/AgeBadge';
import MovieFormModal from '../../components/admin/movies/MovieFormModal';
import MovieBulkImportModal from '../../components/admin/movies/MovieBulkImportModal';
import { formatDuration, formatDate } from '../../utils/formatters';

function getTodayDateStr() {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function createInitialForm() {
  return {
    title: '',
    originalTitle: '',
    genre: 'Hành động',
    duration: 120,
    director: '',
    cast: '',
    country: 'Việt Nam',
    language: 'Tiếng Việt',
    ageRating: 'P',
    poster: '',
    backgroundImage: '',
    trailer: '',
    description: '',
    status: 'now_showing',
    releaseDate: getTodayDateStr(),
    isFeatured: false,
  };
}

export default function AdminMoviesPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [ageFilter, setAgeFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);
  const [formData, setFormData] = useState(() => createInitialForm());
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-movies', { search, statusFilter, ageFilter, page }],
    queryFn: () =>
      movieApi.getMovies({
        search: search || undefined,
        status: statusFilter || undefined,
        ageRating: ageFilter || undefined,
        includeStats: true,
        page,
        limit: 12,
      }),
    placeholderData: keepPreviousData,
  });

  const movies = data?.data || [];
  const totalItems = data?.totalItems || 0;
  const totalPages = data?.totalPages || 1;
  const hasActiveFilters = Boolean(search || statusFilter || ageFilter);

  const invalidateMovies = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-movies'] });
    queryClient.invalidateQueries({ queryKey: ['movies'] });
    queryClient.invalidateQueries({ queryKey: ['admin-movies-all-schedulable'] });
  };

  const handleOpenAdd = () => {
    setEditingMovie(null);
    setFormData(createInitialForm());
    setModalOpen(true);
  };

  const handleOpenEdit = (movie) => {
    setEditingMovie(movie);
    setFormData({
      title: movie.title || '',
      originalTitle: movie.originalTitle || '',
      genre: Array.isArray(movie.genre) ? movie.genre.join(', ') : movie.genre || '',
      duration: movie.duration || 120,
      director: movie.director || '',
      cast: Array.isArray(movie.cast) ? movie.cast.join(', ') : movie.cast || '',
      country: movie.country || '',
      language: movie.language || '',
      ageRating: movie.ageRating || 'P',
      poster: movie.poster || '',
      backgroundImage: movie.backgroundImage || '',
      trailer: movie.trailer || '',
      description: movie.description || '',
      status: movie.status || 'now_showing',
      releaseDate: movie.releaseDate ? movie.releaseDate.slice(0, 10) : '',
      isFeatured: Boolean(movie.isFeatured),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        duration: Number(formData.duration),
        genre: formData.genre.split(',').map((s) => s.trim()).filter(Boolean),
        cast: formData.cast ? formData.cast.split(',').map((s) => s.trim()).filter(Boolean) : [],
        releaseDate: formData.releaseDate || undefined,
      };

      if (editingMovie) {
        await movieApi.updateMovie(editingMovie._id, payload);
        toast.success('Cập nhật phim thành công!');
      } else {
        await movieApi.createMovie(payload);
        toast.success('Thêm phim mới thành công!');
      }

      invalidateMovies();
      setModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusChange = async (movie, newStatus) => {
    if (movie.status === newStatus) return;
    try {
      await movieApi.updateMovie(movie._id, { status: newStatus });
      toast.success(`Đã chuyển "${movie.title}" sang trạng thái mới.`);
      invalidateMovies();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể đổi trạng thái phim.');
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa phim "${title}"?`)) return;

    try {
      await movieApi.deleteMovie(id);
      toast.success('Đã xóa phim thành công.');
      invalidateMovies();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa phim.');
    }
  };

  const getStatusSelectStyle = (st) => {
    switch (st) {
      case 'now_showing':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'coming_soon':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      default:
        return 'bg-[#20242D] text-[#A6B4C8] border-[#383F4E]';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#292E39]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Quản lý phim chiếu rạp
          </h1>
          <p className="text-xs sm:text-sm text-[#A6B4C8] mt-1">
            Quản lý thông tin phim, ảnh banner, trạng thái phát hành và liên kết nhanh sang xếp lịch chiếu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="px-4 py-2 rounded-[8px] font-medium text-xs bg-[#20242D] border border-[#383F4E] hover:bg-[#292E39] text-[#F8FAFC] transition-colors flex items-center gap-2"
          >
            <FileJson className="w-4 h-4 text-[#EB5E60]" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-[8px] font-semibold text-xs bg-[#D13239] hover:bg-[#DC3B42] text-white transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm phim mới</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#151B26] border border-[#292E39] rounded-[8px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-[#7F8EA3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm tên tiếng Việt hoặc tên gốc..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] placeholder-[#7F8EA3] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="now_showing">Đang chiếu</option>
            <option value="coming_soon">Sắp chiếu</option>
            <option value="ended">Đã dừng chiếu</option>
          </select>

          <select
            aria-label="Lọc theo độ tuổi"
            value={ageFilter}
            onChange={(e) => {
              setAgeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="">Tất cả độ tuổi</option>
            <option value="P">P - Mọi lứa tuổi</option>
            <option value="T13">T13 (13+)</option>
            <option value="T16">T16 (16+)</option>
            <option value="T18">T18 (18+)</option>
            <option value="C">C - Cấm chiếu</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setAgeFilter('');
                setPage(1);
              }}
              className="px-3 py-2 rounded-[8px] text-xs text-[#A6B4C8] hover:text-[#F8FAFC] bg-[#20242D] border border-[#292E39] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>

        <span className="text-xs text-[#A6B4C8] tabular-nums">
          Tổng số: <strong className="text-[#F8FAFC]">{totalItems}</strong> phim
        </span>
      </div>

      {/* Content */}
      {isLoading ? (
        <LoadingSpinner text="Đang tải danh sách phim..." />
      ) : isError ? (
        <div className="p-6 rounded-[8px] bg-[#D13239]/10 border border-[#D13239]/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-[#F8FAFC]">
            <AlertCircle className="w-5 h-5 text-[#FF7578]" />
            <span>{error?.response?.data?.message || 'Không thể tải danh sách phim.'}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3.5 py-2 rounded-[8px] bg-[#D13239] text-white text-xs font-semibold"
          >
            Thử lại
          </button>
        </div>
      ) : movies.length === 0 ? (
        <div className="py-16 text-center rounded-[8px] bg-[#151B26] border border-[#292E39]">
          <p className="text-sm text-[#A6B4C8]">Không tìm thấy phim nào phù hợp với bộ lọc.</p>
        </div>
      ) : (
        <div className="bg-[#151B26] border border-[#292E39] rounded-[8px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#A6B4C8]">
              <thead>
                <tr className="border-b border-[#292E39] bg-[#121721] text-[#7F8EA3] text-[11px] font-medium">
                  <th className="py-3 px-4">Phim</th>
                  <th className="py-3 px-4">Độ tuổi / Thời lượng</th>
                  <th className="py-3 px-4">Thể loại</th>
                  <th className="py-3 px-4">Suất chiếu sắp tới</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Khởi chiếu</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292E39] tabular-nums">
                {movies.map((movie) => {
                  const upcomingCount = movie.upcomingShowtimesCount || 0;
                  const missingSchedule = movie.status === 'now_showing' && upcomingCount === 0;

                  return (
                    <tr key={movie._id} className="hover:bg-[#1C2432]/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {movie.poster ? (
                            <img
                              src={movie.poster}
                              alt={movie.title}
                              className="w-10 h-14 object-cover object-top rounded-[4px] bg-[#121721] border border-[#292E39] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-14 rounded-[4px] bg-[#121721] border border-[#292E39] flex items-center justify-center shrink-0">
                              <Film className="w-4 h-4 text-[#7F8EA3]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="font-semibold text-[#F8FAFC] text-sm block truncate max-w-[220px]">
                              {movie.title}
                            </span>
                            {movie.originalTitle && (
                              <span className="text-[11px] text-[#7F8EA3] italic block truncate max-w-[220px]">
                                {movie.originalTitle}
                              </span>
                            )}
                            {(movie.director || movie.country) && (
                              <span className="text-[11px] text-[#7F8EA3] block mt-0.5 truncate max-w-[220px]">
                                {[movie.director, movie.country].filter(Boolean).join(' • ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        <div>
                          <AgeBadge rating={movie.ageRating} />
                        </div>
                        <span className="text-[11px] text-[#A6B4C8] block">
                          {formatDuration(movie.duration)}
                        </span>
                      </td>

                      <td className="py-3 px-4 max-w-[160px]">
                        <span className="line-clamp-2">
                          {Array.isArray(movie.genre) ? movie.genre.join(', ') : movie.genre}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {missingSchedule ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
                            Chưa có suất
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-medium bg-[#20242D] text-[#F8FAFC] border border-[#292E39]">
                            {upcomingCount} suất
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <select
                          aria-label={`Trạng thái phim ${movie.title}`}
                          value={movie.status}
                          onChange={(e) => handleQuickStatusChange(movie, e.target.value)}
                          className={`px-2 py-1 rounded-[6px] border text-[11px] font-semibold focus:outline-none cursor-pointer ${getStatusSelectStyle(
                            movie.status
                          )}`}
                        >
                          <option value="now_showing" className="bg-[#151B26] text-[#F8FAFC]">
                            Đang chiếu
                          </option>
                          <option value="coming_soon" className="bg-[#151B26] text-[#F8FAFC]">
                            Sắp chiếu
                          </option>
                          <option value="ended" className="bg-[#151B26] text-[#F8FAFC]">
                            Đã dừng
                          </option>
                        </select>
                      </td>

                      <td className="py-3 px-4 text-[#A6B4C8] whitespace-nowrap">
                        {formatDate(movie.releaseDate) || '—'}
                      </td>

                      

                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await movieApi.updateMovie(movie._id, { isFeatured: !movie.isFeatured });
                              toast.success(!movie.isFeatured ? 'Đã đưa phim lên nổi bật' : 'Đã gỡ khỏi phim nổi bật');
                              invalidateMovies();
                            } catch (err) {
                              toast.error(err.response?.data?.message || 'Không thể cập nhật.');
                            }
                          }}
                          className={`p-1.5 rounded-[6px] border transition-colors ${
                            movie.isFeatured
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                              : 'bg-[#20242D] border-[#292E39] text-[#7F8EA3] hover:text-amber-400'
                          }`}
                          title={movie.isFeatured ? 'Đang là phim nổi bật' : 'Đánh dấu phim nổi bật'}
                        >
                          <Star className={`w-3.5 h-3.5 ${movie.isFeatured ? 'fill-amber-400' : ''}`} />
                        </button>
                        <Link
                          to={`/admin/showtimes?movieId=${movie._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-[#20242D] border border-[#383F4E] hover:border-[#EB5E60] text-[#EB5E60] text-[11px] font-medium transition-colors"
                          title="Xếp lịch chiếu cho phim này"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>Lên lịch</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(movie)}
                          className="p-1.5 rounded-[6px] bg-[#20242D] border border-[#292E39] hover:border-[#383F4E] text-sky-400 transition-colors"
                          title="Chỉnh sửa đầy đủ thông tin"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(movie._id, movie.title)}
                          className="p-1.5 rounded-[6px] bg-[#20242D] border border-[#292E39] hover:border-[#D13239] text-[#FF7578] transition-colors"
                          title="Xóa phim"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-[#292E39] bg-[#121721] text-xs tabular-nums">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-1.5 rounded-[8px] bg-[#20242D] border border-[#292E39] disabled:opacity-40 text-[#F8FAFC] hover:border-[#383F4E]"
              >
                Trang trước
              </button>
              <span className="text-[#A6B4C8]">
                Trang <strong className="text-[#F8FAFC]">{page}</strong> / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3.5 py-1.5 rounded-[8px] bg-[#20242D] border border-[#292E39] disabled:opacity-40 text-[#F8FAFC] hover:border-[#383F4E]"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal Add / Edit Movie */}
      <MovieFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingMovie={editingMovie}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        isSubmitting={submitting}
      />

      {/* Modal Bulk Import JSON */}
      <MovieBulkImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={invalidateMovies}
      />
    </div>
  );
}
