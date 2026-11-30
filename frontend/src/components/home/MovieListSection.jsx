import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Play, Calendar, Clock } from 'lucide-react';
import AgeBadge from '../common/AgeBadge';
import Modal from '../common/Modal';
import { formatDuration, formatDate } from '../../utils/formatters';

export default function MovieListSection({ nowShowing = [], comingSoon = [] }) {
  const [activeTab, setActiveTab] = useState('now_showing');
  const [trailerUrl, setTrailerUrl] = useState(null);
  const [trailerTitle, setTrailerTitle] = useState('');

  const displayMovies = activeTab === 'now_showing' ? nowShowing : comingSoon;

  const openTrailer = (movie, e) => {
    e.preventDefault();
    e.stopPropagation();
    setTrailerTitle(movie.title);
    let url = movie.trailer || '';
    if (url.includes('watch?v=')) {
      url = url.replace('watch?v=', 'embed/');
    } else if (url.includes('youtu.be/')) {
      const id = url.split('youtu.be/')[1]?.split('?')[0];
      url = `https://www.youtube.com/embed/${id}`;
    }
    setTrailerUrl(url);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
      {/* Tab Switcher */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={() => setActiveTab('now_showing')}
            className={`relative pb-3 px-3 text-base sm:text-xl font-extrabold tracking-tight transition-all ${
              activeTab === 'now_showing'
                ? 'text-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-rose-600'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            PHIM ĐANG CHIẾU
            <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-600/20 text-rose-400 border border-rose-500/30">
              {nowShowing.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('coming_soon')}
            className={`relative pb-3 px-3 text-base sm:text-xl font-extrabold tracking-tight transition-all ${
              activeTab === 'coming_soon'
                ? 'text-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-rose-600'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            PHIM SẮP CHIẾU
            <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
              {comingSoon.length}
            </span>
          </button>
        </div>

        <Link
          to="/movies"
          className="text-xs sm:text-sm font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors"
        >
          <span>Xem tất cả phim</span>
          <span>→</span>
        </Link>
      </div>

      {/* Movies Grid */}
      {displayMovies.length === 0 ? (
        <div className="text-center py-16 bg-[#121826]/40 rounded-2xl border border-slate-800/80">
          <p className="text-slate-400 text-sm">Hiện chưa có phim nào trong danh mục này.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {displayMovies.map((movie) => (
            <Link
              key={movie._id}
              to={`/movies/${movie._id}`}
              className="group relative bg-[#131926] border border-slate-800/80 hover:border-rose-500/50 rounded-2xl overflow-hidden shadow-lg transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
            >
              {/* Poster Container */}
              <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
                <img
                  src={
                    movie.poster ||
                    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80'
                  }
                  alt={movie.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />

                {/* Gradient Shadow Top & Bottom */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#131926] via-transparent to-black/60 pointer-events-none" />

                {/* Age Rating Badge */}
                <div className="absolute top-2.5 left-2.5 z-10">
                  <AgeBadge rating={movie.ageRating} />
                </div>

                {/* Format / Quality Tag */}
                <div className="absolute top-2.5 right-2.5 z-10">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-black/60 backdrop-blur-md text-amber-300 border border-amber-400/30">
                    2D/3D
                  </span>
                </div>

                {/* Hover Action Overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                  {movie.trailer && (
                    <button
                      onClick={(e) => openTrailer(movie, e)}
                      className="p-3.5 rounded-full bg-white/20 hover:bg-rose-600 text-white backdrop-blur-md transition-all scale-90 group-hover:scale-100"
                      title="Xem Trailer"
                    >
                      <Play className="w-5 h-5 fill-white" />
                    </button>
                  )}
                  {/* <Link
                    to={`/movies/${movie._id}`}
                    className="w-full py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white text-center shadow-lg transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>Mua Vé Ngay</span>
                  </Link> */}
                </div>
              </div>

              {/* Movie Info */}
              <div className="p-4 flex flex-col flex-1 justify-between">
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-white group-hover:text-rose-400 transition-colors line-clamp-1">
                    {/* <Link to={`/movies/${movie._id}`}>{movie.title}</Link> */}
                    {movie.title}
                  </h3>
                  {movie.originalTitle && (
                    <p className="text-xs text-slate-400 italic line-clamp-1 mb-2">
                      {movie.originalTitle}
                    </p>
                  )}

                  <div className="text-xs text-slate-400 space-y-1 mb-3">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDuration(movie.duration)}</span>
                    </div>
                    {movie.releaseDate && (
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Khởi chiếu: {formatDate(movie.releaseDate)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Card Action */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-400 truncate max-w-[120px]">
                    {Array.isArray(movie.genre) ? movie.genre.join(', ') : movie.genre}
                  </span>
                  {/* <Link
                    to={`/movies/${movie._id}`}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600/15 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/25 transition-all"
                  >
                    Mua Vé
                  </Link> */}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Trailer Dialog */}
      <Modal
        isOpen={!!trailerUrl}
        onClose={() => setTrailerUrl(null)}
        title={`Trailer: ${trailerTitle}`}
        maxWidth="max-w-4xl"
      >
        <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
          {trailerUrl && (
            <iframe
              src={trailerUrl}
              title={trailerTitle}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </Modal>
    </section>
  );
}
