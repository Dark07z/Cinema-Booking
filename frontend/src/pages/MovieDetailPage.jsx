import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { movieApi } from '../api/movies';
import { showtimeApi } from '../api/showtimes';
import AgeBadge from '../components/common/AgeBadge';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  Calendar,
  Clock,
  Play,
  Ticket,
  MapPin,
  Globe,
  Film,
} from 'lucide-react';
import { formatDuration, formatDate, formatCurrency } from '../utils/formatters';

export default function MovieDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [trailerModalOpen, setTrailerModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');

  const { data: movie, isLoading: loadingMovie } = useQuery({
    queryKey: ['movie', id],
    queryFn: () => movieApi.getMovieById(id),
  });

  const { data: showtimes = [] } = useQuery({
    queryKey: ['showtimes', 'movie', id],
    queryFn: () => showtimeApi.getShowtimesByMovie(id),
  });

  if (loadingMovie) {
    return <LoadingSpinner text="Đang tải chi tiết phim..." />;
  }

  if (!movie) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-slate-400 mb-4">Không tìm thấy thông tin bộ phim này.</p>
        <Link to="/movies" className="text-rose-400 font-semibold hover:underline">
          Quay lại danh sách phim
        </Link>
      </div>
    );
  }

  const uniqueDates = Array.from(
    new Set(showtimes.map((s) => s.date?.slice(0, 10)))
  ).filter(Boolean).sort();

  const activeDate = selectedDate || uniqueDates[0] || '';

  const filteredShowtimes = showtimes.filter((s) => s.date?.startsWith(activeDate));

  const cinemasMap = {};
  filteredShowtimes.forEach((s) => {
    const cinemaName = s.bioskopId?.name || 'PTIT Cinema';
    const cinemaAddress = s.bioskopId?.address || 'Km10, Đường Nguyễn Trãi, Q. Hà Đông, Hà Nội';
    const cinemaId = s.bioskopId?._id || cinemaName;

    if (!cinemasMap[cinemaId]) {
      cinemasMap[cinemaId] = {
        name: cinemaName,
        address: cinemaAddress,
        slots: [],
      };
    }
    cinemasMap[cinemaId].slots.push(s);
  });

  const getEmbedUrl = (url) => {
    if (!url) return '';
    if (url.includes('embed/')) return url;
    if (url.includes('watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) {
      const vidId = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${vidId}`;
    }
    return url;
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Backdrop Header */}
      <div className="relative w-full h-[320px] sm:h-[400px] overflow-hidden bg-slate-950">
        <div
          className="absolute inset-0 bg-cover bg-center filter brightness-40 blur-sm scale-105"
          style={{
            backgroundImage: `url(${movie.backgroundImage || movie.poster})`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#10141B] via-[#10141B]/70 to-transparent" />
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-48 relative z-10">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          {/* Poster & Quick Trailer */}
          <div className="w-full md:w-72 shrink-0 flex flex-col items-center">
            <div className="w-64 md:w-full aspect-[2/3] rounded-2xl overflow-hidden border-2 border-slate-700/80 shadow-2xl bg-slate-900 relative group">
              <img
                src={movie.poster}
                alt={movie.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 z-10">
                <AgeBadge rating={movie.ageRating} />
              </div>

              {movie.trailer && (
                <button
                  onClick={() => setTrailerModalOpen(true)}
                  className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 text-white font-semibold text-xs"
                >
                  <div className="p-3.5 rounded-full bg-rose-600 text-white shadow-lg shadow-rose-600/50">
                    <Play className="w-6 h-6 fill-white" />
                  </div>
                  <span>Xem Trailer</span>
                </button>
              )}
            </div>

            {movie.trailer && (
              <button
                onClick={() => setTrailerModalOpen(true)}
                className="w-64 md:w-full mt-3 py-2.5 rounded-xl font-semibold text-xs bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Xem Trailer</span>
              </button>
            )}
          </div>

          {/* Movie Meta Information */}
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-rose-600/20 text-rose-400 border border-rose-500/30">
                {movie.status === 'now_showing' ? 'Đang Chiếu' : 'Sắp Chiếu'}
              </span>
              <AgeBadge rating={movie.ageRating} showDesc />
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {movie.title}
            </h1>
            {movie.originalTitle && (
              <p className="text-base text-slate-400 italic -mt-2">
                {movie.originalTitle}
              </p>
            )}

            {/* Quick stats pills */}
            <div className="flex flex-wrap gap-4 text-xs text-slate-300 pt-1">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-rose-500" />
                <span>{formatDuration(movie.duration)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-rose-500" />
                <span>Khởi chiếu: {formatDate(movie.releaseDate)}</span>
              </div>
              {movie.country && (
                <div className="flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-rose-500" />
                  <span>{movie.country}</span>
                </div>
              )}
              {movie.language && (
                <div className="flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-rose-500" />
                  <span>{movie.language}</span>
                </div>
              )}
            </div>

            {/* Genres */}
            <div className="flex flex-wrap gap-2 pt-1">
              {Array.isArray(movie.genre) &&
                movie.genre.map((g, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#161d2d] border border-slate-700 text-slate-200"
                  >
                    {g}
                  </span>
                ))}
            </div>

            {/* Credits */}
            <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800">
              {movie.director && (
                <p>
                  <strong className="text-slate-400">Đạo diễn:</strong> {movie.director}
                </p>
              )}
              {movie.cast && movie.cast.length > 0 && (
                <p>
                  <strong className="text-slate-400">Diễn viên:</strong>{' '}
                  {Array.isArray(movie.cast) ? movie.cast.join(', ') : movie.cast}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="pt-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-1.5">
                Nội dung phim
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed">
                {movie.description ||
                  'Bộ phim hứa hẹn mang đến những giây phút thăng hoa và kịch tính tuyệt vời cho khán giả yêu điện ảnh tại Trung tâm Chiếu phim PTIT.'}
              </p>
            </div>
          </div>
        </div>

        {/* ----------------- SHOWTIMES SECTION ----------------- */}
        <section className="mt-14 pt-8 border-t border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-600/20 text-rose-400 border border-rose-500/30">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-white tracking-tight">
                  Lịch Chiếu & Đặt Vé
                </h2>
                <p className="text-xs text-slate-400">Chọn ngày và khung giờ chiếu phù hợp</p>
              </div>
            </div>
          </div>

          {/* Date Selector Tabs */}
          {uniqueDates.length === 0 ? (
            <div className="p-8 text-center bg-[#131926] rounded-2xl border border-slate-800 text-slate-400 text-sm">
              Hiện chưa có lịch chiếu cho bộ phim này. Vui lòng quay lại sau!
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3 pb-2">
                {uniqueDates.map((dateStr) => {
                  const isSelected = dateStr === activeDate;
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

              {/* Showtimes by Cinema */}
              <div className="space-y-4">
                {Object.entries(cinemasMap).map(([cid, cinemaGroup]) => (
                  <div
                    key={cid}
                    className="p-5 rounded-2xl bg-[#121826] border border-slate-800/90 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-white text-base flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-rose-500" />
                          <span>{cinemaGroup.name}</span>
                        </h4>
                        <p className="text-xs text-slate-400 ml-6">{cinemaGroup.address}</p>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap gap-2.5">
                      {cinemaGroup.slots.map((slot) => (
                        <button
                          key={slot._id}
                          onClick={() => navigate(`/booking/${slot._id}`)}
                          className="group relative px-4 py-2.5 rounded-xl bg-[#182133] hover:bg-rose-600 border border-slate-700/80 hover:border-rose-500 transition-all flex flex-col items-center"
                        >
                          <span className="text-sm font-extrabold text-white group-hover:text-white">
                            {slot.startTime}
                          </span>
                          <span className="text-[10px] text-slate-400 group-hover:text-rose-100">
                            {slot.format} • {slot.studioId?.name || 'Phòng'}
                          </span>
                          <span className="text-[10px] font-semibold text-amber-400 group-hover:text-amber-200 mt-0.5">
                            {formatCurrency(slot.basePrice)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section> 
      </div>

      {/* Trailer Dialog */}
      <Modal
        isOpen={trailerModalOpen}
        onClose={() => setTrailerModalOpen(false)}
        title={`Trailer: ${movie.title}`}
        maxWidth="max-w-4xl"
      >
        <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
          {movie.trailer && (
            <iframe
              src={getEmbedUrl(movie.trailer)}
              title={movie.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
