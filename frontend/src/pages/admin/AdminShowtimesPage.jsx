import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Copy,
  Calendar,
  List,
  LayoutGrid,
  Power,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { showtimeApi } from '../../api/showtimes';
import { movieApi } from '../../api/movies';
import { cinemaApi } from '../../api/cinemas';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ShowtimeFormModal from '../../components/admin/showtimes/ShowtimeFormModal';
import CopyScheduleModal from '../../components/admin/showtimes/CopyScheduleModal';
import RoomScheduleBoard from '../../components/admin/showtimes/RoomScheduleBoard';
import { formatCurrency, formatDate } from '../../utils/formatters';

function getVnDateStr(offsetDays = 0) {
  return new Date(Date.now() + 7 * 60 * 60 * 1000 + offsetDays * 86400000)
    .toISOString()
    .slice(0, 10);
}

function isWeekendDate(dateStr) {
  const [y, m, d] = String(dateStr || '').split('-').map(Number);
  if (!y || !m || !d) return false;
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 || day === 5 || day === 6;
}

const VALID_FORMATS = new Set(['2D', '3D', 'IMAX', '4DX']);

export default function AdminShowtimesPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMovieParam = searchParams.get('movieId') || '';

  const [viewMode, setViewMode] = useState(initialMovieParam ? 'table' : 'board'); // 'board' | 'table'
  const [dateFilter, setDateFilter] = useState(() => (initialMovieParam ? '' : getVnDateStr(0)));
  const [bioskopFilter, setBioskopFilter] = useState('');
  const [studioFilter, setStudioFilter] = useState('');
  const [movieFilter, setMovieFilter] = useState(initialMovieParam);
  const [formatFilter, setFormatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [editingShowtime, setEditingShowtime] = useState(null);
  const [selectedTimes, setSelectedTimes] = useState(['19:00']);
  const [skipConflicts, setSkipConflicts] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState(() => {
    const today = getVnDateStr(0);
    return {
      movieId: initialMovieParam,
      bioskopId: '',
      studioId: '',
      date: today,
      startTime: '19:00',
      format: '2D',
      language: 'sub',
      basePrice: 80000,
      dayMultiplier: isWeekendDate(today) ? 1.2 : 1.0,
      isActive: true,
    };
  });

  // Reference Queries
  const { data: moviesRes } = useQuery({
    queryKey: ['admin-movies-all-schedulable'],
    queryFn: () => movieApi.getMovies({ limit: 200 }),
  });

  const { data: cinemasData } = useQuery({
    queryKey: ['admin-cinemas-list'],
    queryFn: () => cinemaApi.getCinemas(true),
  });

  const { data: studiosData } = useQuery({
    queryKey: ['admin-studios-list'],
    queryFn: cinemaApi.getStudios,
  });

  const allMovies = useMemo(() => moviesRes?.data || [], [moviesRes?.data]);
  const schedulableMovies = useMemo(
    () => allMovies.filter((m) => m.status === 'now_showing' || m.status === 'coming_soon'),
    [allMovies]
  );
  const cinemas = useMemo(() => cinemasData || [], [cinemasData]);
  const studios = useMemo(() => studiosData || [], [studiosData]);

  const filterStudios = useMemo(
    () =>
      studios.filter(
        (s) => !bioskopFilter || (s.bioskopId?._id || s.bioskopId) === bioskopFilter
      ),
    [studios, bioskopFilter]
  );

  // Active date used for Board mode
  const effectiveDate = viewMode === 'board' ? dateFilter || getVnDateStr(0) : dateFilter;

  const {
    data: showtimesData,
    isLoading: loadingShowtimes,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      'admin-showtimes',
      {
        viewMode,
        effectiveDate,
        bioskopFilter,
        studioFilter,
        movieFilter,
        formatFilter,
        statusFilter,
        search,
        page,
      },
    ],
    queryFn: () =>
      showtimeApi.getAdminShowtimes({
        date: effectiveDate || undefined,
        bioskopId: bioskopFilter || undefined,
        studioId: studioFilter || undefined,
        movieId: movieFilter || undefined,
        format: formatFilter || undefined,
        status: statusFilter,
        search: search || undefined,
        page: viewMode === 'board' ? 1 : page,
        limit: viewMode === 'board' ? 200 : 15,
      }),
    placeholderData: keepPreviousData,
  });

  const showtimes = showtimesData?.data || [];
  const totalItems = showtimesData?.totalItems || 0;
  const totalPages = showtimesData?.totalPages || 1;

  const boardStudios = useMemo(() => {
    if (studioFilter) {
      return studios.filter((s) => s._id === studioFilter);
    }
    return filterStudios;
  }, [studios, filterStudios, studioFilter]);

  const invalidateShowtimes = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-showtimes'] });
    queryClient.invalidateQueries({ queryKey: ['showtimes'] });
    queryClient.invalidateQueries({ queryKey: ['admin-room-day-slots'] });
    queryClient.invalidateQueries({ queryKey: ['admin-movies'] });
  };

  const handleOpenAdd = (overrides = {}) => {
    const defaultCinemaId = overrides.bioskopId || bioskopFilter || cinemas[0]?._id || '';
    const cinemaStudios = studios.filter(
      (s) => (s.bioskopId?._id || s.bioskopId) === defaultCinemaId
    );
    const defaultStudio =
      (overrides.studioId && studios.find((s) => s._id === overrides.studioId)) ||
      cinemaStudios[0] ||
      null;
    const defaultDate = overrides.date || effectiveDate || getVnDateStr(0);
    const suggestedFormat =
      defaultStudio && VALID_FORMATS.has(defaultStudio.screenType)
        ? defaultStudio.screenType
        : '2D';

    setEditingShowtime(null);
    setSelectedTimes(['19:00']);
    setSkipConflicts(true);
    setFormData({
      movieId: overrides.movieId || movieFilter || schedulableMovies[0]?._id || '',
      bioskopId: defaultCinemaId,
      studioId: defaultStudio?._id || '',
      date: defaultDate,
      startTime: '19:00',
      format: suggestedFormat,
      language: 'sub',
      basePrice: 80000,
      dayMultiplier: isWeekendDate(defaultDate) ? 1.2 : 1.0,
      isActive: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (st) => {
    setEditingShowtime(st);
    setFormData({
      movieId: st.movieId?._id || st.movieId || '',
      bioskopId: st.bioskopId?._id || st.bioskopId || '',
      studioId: st.studioId?._id || st.studioId || '',
      date: st.dateStr || (st.date ? String(st.date).slice(0, 10) : getVnDateStr(0)),
      startTime: st.startTime || '19:00',
      format: st.format || '2D',
      language: st.language || 'sub',
      basePrice: st.basePrice ?? 80000,
      dayMultiplier: st.dayMultiplier ?? 1.0,
      isActive: st.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingShowtime) {
        await showtimeApi.updateShowtime(editingShowtime._id, {
          ...formData,
          basePrice: Number(formData.basePrice),
          dayMultiplier: Number(formData.dayMultiplier),
        });
        toast.success('Cập nhật suất chiếu thành công!');
      } else if (selectedTimes.length > 1) {
        const res = await showtimeApi.createBulkShowtimes({
          movieId: formData.movieId,
          bioskopId: formData.bioskopId,
          studioId: formData.studioId,
          date: formData.date,
          startTimes: selectedTimes,
          format: formData.format,
          language: formData.language,
          basePrice: Number(formData.basePrice),
          dayMultiplier: Number(formData.dayMultiplier),
          skipConflicts,
        });
        toast.success(res.message || 'Đã xếp lịch hàng loạt thành công!');
      } else {
        await showtimeApi.createShowtime({
          ...formData,
          startTime: selectedTimes[0] || formData.startTime,
          basePrice: Number(formData.basePrice),
          dayMultiplier: Number(formData.dayMultiplier),
        });
        toast.success('Thêm suất chiếu thành công!');
      }

      invalidateShowtimes();
      setModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu suất chiếu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (st) => {
    const nextActive = !st.isActive;
    try {
      await showtimeApi.updateShowtime(st._id, { isActive: nextActive });
      toast.success(nextActive ? 'Đã mở bán suất chiếu.' : 'Đã tạm ngưng suất chiếu.');
      invalidateShowtimes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể đổi trạng thái suất chiếu.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa suất chiếu này?')) return;
    try {
      await showtimeApi.deleteShowtime(id);
      toast.success('Đã xóa suất chiếu.');
      invalidateShowtimes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa suất chiếu.');
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setBioskopFilter('');
    setStudioFilter('');
    setMovieFilter('');
    setFormatFilter('');
    setStatusFilter('all');
    setDateFilter(viewMode === 'board' ? getVnDateStr(0) : '');
    setPage(1);
    if (searchParams.has('movieId')) {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#292E39]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Quản lý lịch &amp; suất chiếu
          </h1>
          <p className="text-xs sm:text-sm text-[#A6B4C8] mt-1">
            Xếp lịch 1 hoặc nhiều suất cùng lúc, theo dõi lịch trống từng phòng và tự động chặn trùng giờ (kèm 15 phút dọn phòng).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {/* View Mode Switcher */}
          <div className="inline-flex items-center p-1 rounded-[8px] bg-[#151B26] border border-[#292E39]">
            <button
              type="button"
              onClick={() => {
                setViewMode('board');
                if (!dateFilter) setDateFilter(getVnDateStr(0));
              }}
              className={`px-3 py-1.5 rounded-[6px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'board'
                  ? 'bg-[#D13239] text-white'
                  : 'text-[#A6B4C8] hover:text-[#F8FAFC]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Lịch phòng</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('table');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-[6px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#D13239] text-white'
                  : 'text-[#A6B4C8] hover:text-[#F8FAFC]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Bảng danh sách</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCopyModalOpen(true)}
            className="px-3.5 py-2 rounded-[8px] font-medium text-xs bg-[#20242D] border border-[#383F4E] hover:bg-[#292E39] text-[#F8FAFC] inline-flex items-center gap-1.5 transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-[#EB5E60]" />
            <span>Sao chép ngày</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAdd()}
            className="px-4 py-2 rounded-[8px] font-semibold text-xs bg-[#D13239] hover:bg-[#DC3B42] text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm suất chiếu</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#151B26] border border-[#292E39] rounded-[8px] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search Movie */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#7F8EA3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên phim..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] placeholder-[#7F8EA3] focus:outline-none focus:border-[#EB5E60]"
            />
          </div>

          {/* Cinema Filter */}
          <select
            aria-label="Lọc theo rạp"
            value={bioskopFilter}
            onChange={(e) => {
              setBioskopFilter(e.target.value);
              setStudioFilter('');
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="">Tất cả cụm rạp</option>
            {cinemas.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Studio Filter */}
          <select
            aria-label="Lọc theo phòng chiếu"
            value={studioFilter}
            onChange={(e) => {
              setStudioFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="">Tất cả phòng chiếu</option>
            {filterStudios.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.screenType})
              </option>
            ))}
          </select>

          {/* Format Filter */}
          <select
            aria-label="Lọc theo định dạng"
            value={formatFilter}
            onChange={(e) => {
              setFormatFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="">Tất cả định dạng</option>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
            <option value="IMAX">IMAX</option>
            <option value="4DX">4DX</option>
          </select>

          {/* Status Filter */}
          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#EB5E60]"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang mở bán</option>
            <option value="inactive">Đang tạm ngưng</option>
          </select>
        </div>

        {/* Second Filter Row: Movie Filter + Quick Date Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#292E39]">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="w-4 h-4 text-[#EB5E60]" />
            <input
              type="date"
              aria-label="Lọc ngày chiếu"
              value={effectiveDate}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#EB5E60]"
            />

            {[
              { label: 'Hôm nay', value: getVnDateStr(0) },
              { label: 'Ngày mai', value: getVnDateStr(1) },
              { label: 'Ngày kia', value: getVnDateStr(2) },
              ...(viewMode === 'table' ? [{ label: 'Tất cả ngày', value: '' }] : []),
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setDateFilter(chip.value);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-[6px] text-xs font-medium border transition-colors ${
                  effectiveDate === chip.value
                    ? 'bg-[#D13239] border-[#D13239] text-white'
                    : 'bg-[#20242D] border-[#292E39] text-[#A6B4C8] hover:text-[#F8FAFC]'
                }`}
              >
                {chip.label}
              </button>
            ))}

            <select
              aria-label="Lọc theo phim"
              value={movieFilter}
              onChange={(e) => {
                setMovieFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-[8px] bg-[#20242D] border border-[#292E39] text-xs text-[#F8FAFC] max-w-[220px] focus:outline-none focus:border-[#EB5E60]"
            >
              <option value="">Tất cả phim</option>
              {allMovies.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleResetFilters}
              className="px-2.5 py-1.5 rounded-[6px] text-xs text-[#A6B4C8] hover:text-[#F8FAFC] bg-[#20242D] border border-[#292E39] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Đặt lại</span>
            </button>
          </div>

          <span className="text-xs text-[#A6B4C8] tabular-nums">
            Tổng số: <strong className="text-[#F8FAFC]">{totalItems}</strong> suất chiếu
          </span>
        </div>
      </div>

      {/* Main Content */}
      {loadingShowtimes ? (
        <LoadingSpinner text="Đang tải danh sách suất chiếu..." />
      ) : isError ? (
        <div className="p-6 rounded-[8px] bg-[#D13239]/10 border border-[#D13239]/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-[#F8FAFC]">
            <AlertCircle className="w-5 h-5 text-[#FF7578]" />
            <span>{error?.response?.data?.message || 'Không thể tải danh sách suất chiếu.'}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3.5 py-2 rounded-[8px] bg-[#D13239] text-white text-xs font-semibold"
          >
            Thử lại
          </button>
        </div>
      ) : viewMode === 'board' ? (
        <RoomScheduleBoard
          studios={boardStudios}
          showtimes={showtimes}
          selectedDate={effectiveDate}
          onQuickAddInRoom={(studio) =>
            handleOpenAdd({
              bioskopId: studio.bioskopId?._id || studio.bioskopId,
              studioId: studio._id,
              date: effectiveDate,
            })
          }
          onEdit={handleOpenEdit}
          onToggleActive={handleToggleActive}
          onDelete={handleDelete}
        />
      ) : showtimes.length === 0 ? (
        <div className="py-16 text-center rounded-[8px] bg-[#151B26] border border-[#292E39]">
          <p className="text-sm text-[#A6B4C8]">Không có suất chiếu nào phù hợp với bộ lọc.</p>
        </div>
      ) : (
        <div className="bg-[#151B26] border border-[#292E39] rounded-[8px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#A6B4C8]">
              <thead>
                <tr className="border-b border-[#292E39] bg-[#121721] text-[#7F8EA3] text-[11px] font-medium">
                  <th className="py-3 px-4">Phim</th>
                  <th className="py-3 px-4">Rạp &amp; Phòng</th>
                  <th className="py-3 px-4">Ngày</th>
                  <th className="py-3 px-4">Khung giờ</th>
                  <th className="py-3 px-4">Định dạng</th>
                  <th className="py-3 px-4">Giá vé</th>
                  <th className="py-3 px-4">Ghế đã bán</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292E39] tabular-nums">
                {showtimes.map((st) => {
                  const soldCount = st.confirmedSeatsCount ?? st.bookedSeats?.length ?? 0;
                  const capacity = st.totalSeats || st.studioId?.totalSeats || 100;

                  return (
                    <tr key={st._id} className="hover:bg-[#1C2432]/50 transition-colors">
                      <td className="py-3 px-4 max-w-[200px]">
                        <span className="font-semibold text-[#F8FAFC] block truncate">
                          {st.movieId?.title || 'Phim'}
                        </span>
                        <span className="text-[11px] text-[#7F8EA3]">
                          {st.movieId?.duration ? `${st.movieId.duration} phút` : ''}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-[#F8FAFC] font-medium block">
                          {st.studioId?.name || 'Phòng'}
                        </span>
                        <span className="text-[11px] text-[#7F8EA3]">
                          {st.bioskopId?.name || 'Rạp'}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">{formatDate(st.date)}</td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-bold text-[#FF7578]">{st.startTime}</span>
                        {st.endTime && (
                          <span className="text-[#7F8EA3]"> – {st.endTime}</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-[4px] bg-[#20242D] border border-[#383F4E] text-amber-300 font-semibold text-[11px]">
                          {st.format} • {st.language === 'dub' ? 'Lồng tiếng' : 'Phụ đề'}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-bold text-emerald-400 block">
                          {formatCurrency(st.basePrice)}
                        </span>
                        {st.dayMultiplier !== 1 && (
                          <span className="text-[10px] text-[#7F8EA3]">
                            Hệ số x{st.dayMultiplier}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-[#F8FAFC]">
                          {soldCount} / {capacity}
                        </span>
                        {st.pendingSeatsCount > 0 && (
                          <span className="text-[10px] text-amber-400 block">
                            +{st.pendingSeatsCount} đang giữ
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(st)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[11px] font-semibold border transition-colors ${
                            st.isActive
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                              : 'bg-[#20242D] text-[#A6B4C8] border-[#383F4E] hover:text-[#F8FAFC]'
                          }`}
                          title="Bấm để chuyển trạng thái Mở / Tạm ngưng"
                        >
                          <Power className="w-3 h-3" />
                          <span>{st.isActive ? 'Đang mở' : 'Tạm ngưng'}</span>
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(st)}
                          className="p-1.5 rounded-[6px] bg-[#20242D] border border-[#292E39] hover:border-[#383F4E] text-sky-400"
                          title="Chỉnh sửa suất chiếu"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(st._id)}
                          className="p-1.5 rounded-[6px] bg-[#20242D] border border-[#292E39] hover:border-[#D13239] text-[#FF7578]"
                          title="Xóa suất chiếu"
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

      {/* Modal Add / Bulk Add / Edit Showtime */}
      <ShowtimeFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingShowtime={editingShowtime}
        formData={formData}
        setFormData={setFormData}
        selectedTimes={selectedTimes}
        setSelectedTimes={setSelectedTimes}
        skipConflicts={skipConflicts}
        setSkipConflicts={setSkipConflicts}
        movies={schedulableMovies}
        cinemas={cinemas}
        studios={studios}
        onSubmit={handleSubmit}
        isSubmitting={submitting}
      />

      {/* Modal Copy Schedule */}
      <CopyScheduleModal
        isOpen={copyModalOpen}
        onClose={() => setCopyModalOpen(false)}
        cinemas={cinemas}
        onSuccess={invalidateShowtimes}
      />
    </div>
  );
}
