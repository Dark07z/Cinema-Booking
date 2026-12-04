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
  }, [bannerMovies.length, currentIndex]);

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
    <div className="relative w-full max-w-[1200px] mx-auto aspect-[21/9] rounded-[28px] overflow-hidden bg-canvas mt-6 shadow-xl">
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

      {/* Slide Navigation Buttons */}
      {bannerMovies.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/40 hover:bg-brand/80 text-white backdrop-blur-sm border border-white/10 transition-all"
            aria-label="Previous movie"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/40 hover:bg-brand/80 text-white backdrop-blur-sm border border-white/10 transition-all"
            aria-label="Next movie"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      {/* Carousel dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {bannerMovies.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`h-2 rounded-full transition-all ${
              idx === currentIndex ? 'w-2 bg-brand-hover' : 'w-2 bg-slate-600 hover:bg-slate-400'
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
