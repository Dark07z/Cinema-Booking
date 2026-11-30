import { useState, useEffect } from 'react';
import { Play, Ticket, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import AgeBadge from '../common/AgeBadge';
import Modal from '../common/Modal';
import { formatDuration } from '../../utils/formatters';

export default function HeroBanner({ movies = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [trailerModalOpen, setTrailerModalOpen] = useState(false);

  // Take top 5 featured movies
  const bannerMovies = movies.slice(0, 5);

  useEffect(() => {
    if (bannerMovies.length === 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % bannerMovies.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [bannerMovies.length]);

  if (bannerMovies.length === 0) return null;

  const currentMovie = bannerMovies[currentIndex] || bannerMovies[0];

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % bannerMovies.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + bannerMovies.length) % bannerMovies.length);
  };

  // Convert youtube url to embed format if needed
  const getEmbedUrl = (url) => {
    if (!url) return '';
    if (url.includes('embed/')) return url;
    if (url.includes('watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) {
      const id = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${id}`;
    }
    return url;
  };

  return (
    // <div className="relative w-full h-[450px] sm:h-[520px] lg:h-[600px] overflow-hidden bg-slate-950">
    <div className="relative w-full max-w-[1200px] mx-auto aspect-[21/9] rounded-[28px] overflow-hidden bg-slate-950 mt-6 shadow-xl">
      {/* Background with blur and dark gradient */}
      {/* <div
        className="absolute top-0 left-0 w-full h-full bg-center transition-all duration-700 ease-in-out "
        style={{
          backgroundImage: `url(${currentMovie.backgroundImage || currentMovie.poster})`,
        }}
      /> */}
      {/* Background image */}
      <Link
        to={`/movies/${currentMovie._id}`}
        className="block absolute top-0 left-0 w-full h-full z-10"
        aria-label={currentMovie.title}
      >
        <div
          className="absolute top-0 left-0 w-full h-full bg-cover bg-no-repeat bg-center transition-all duration-700 ease-in-out"
          style={{
            backgroundImage: `url(${currentMovie.backgroundImage || currentMovie.poster})`,
          }}
        />
      </Link>
        {/* <div
          className="absolute top-0 left-0 w-full h-full bg-cover bg-no-repeat bg-center transition-all duration-700 ease-in-out"
          style={{
            backgroundImage: `url(${currentMovie.backgroundImage || currentMovie.poster})`,
          }}
        /> */}
      {/* <div className="absolute inset-0 bg-gradient-to-t from-[#10141B] via-[#10141B]/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#10141B] via-[#10141B]/70 to-transparent" /> */}

      {/* Slide Navigation Buttons */}
      {bannerMovies.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/40 hover:bg-rose-600/80 text-white backdrop-blur-sm border border-white/10 transition-all"
            aria-label="Previous movie"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/40 hover:bg-rose-600/80 text-white backdrop-blur-sm border border-white/10 transition-all"
            aria-label="Next movie"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      {/* Content */}
      {/* <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center">
        <div className="max-w-2xl space-y-4 sm:space-y-5 animate-in fade-in slide-in-from-left duration-500"> */}
          {/* Tags */}
          {/* <div className="flex flex-wrap items-center gap-2.5">
            <AgeBadge rating={currentMovie.ageRating} showDesc />
            <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-rose-600/20 text-rose-400 border border-rose-500/30">
              {currentMovie.status === 'now_showing' ? 'Đang Chiếu' : 'Sắp Chiếu'}
            </span>
            <span className="text-xs text-slate-300">
              ⏱ {formatDuration(currentMovie.duration)}
            </span>
          </div> */}

          {/* Title */}
          {/* <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight line-clamp-2">
            {currentMovie.title}
          </h1>

          {currentMovie.originalTitle && (
            <p className="text-sm sm:text-base text-slate-300 font-medium italic -mt-2">
              {currentMovie.originalTitle}
            </p>
          )} */}

          {/* Genres */}
          {/* <div className="flex flex-wrap gap-2 text-xs text-slate-300">
            {Array.isArray(currentMovie.genre) &&
              currentMovie.genre.map((g, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700/60"
                >
                  {g}
                </span>
              ))}
          </div> */}

          {/* Description */}
          {/* <p className="text-sm text-slate-300 leading-relaxed line-clamp-3 max-w-xl">
            {currentMovie.description || 'Trải nghiệm điện ảnh đỉnh cao tại Trung tâm Chiếu phim Quốc gia.'}
          </p> */}

          {/* Action buttons */}
          {/* <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              to={`/movies/${currentMovie._id}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white shadow-lg shadow-rose-600/30 transition-all hover:scale-105"
            >
              <Ticket className="w-4 h-4" />
              <span>Đặt Vé Ngay</span>
            </Link>

            {currentMovie.trailer && (
              <button
                onClick={() => setTrailerModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Xem Trailer</span>
              </button>
            )}

            <Link
              to={`/movies/${currentMovie._id}`}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl font-semibold text-sm text-slate-300 hover:text-white transition-colors"
            >
              <Info className="w-4 h-4" />
              <span>Chi tiết</span>
            </Link>
          </div>
        </div>
      </div> */}

      {/* Carousel dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {bannerMovies.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`h-2 rounded-full transition-all ${
              idx === currentIndex ? 'w-2 bg-rose-500' : 'w-2 bg-slate-600 hover:bg-slate-400'
            }`}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>

      {/* Trailer Modal */}
      <Modal
        isOpen={trailerModalOpen}
        onClose={() => setTrailerModalOpen(false)}
        title={`Trailer: ${currentMovie.title}`}
        maxWidth="max-w-4xl"
      >
        <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
          <iframe
            src={getEmbedUrl(currentMovie.trailer)}
            title={currentMovie.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </Modal>
    </div>
  );
}
