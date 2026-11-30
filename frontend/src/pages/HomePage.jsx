import { useQuery } from '@tanstack/react-query';
import { movieApi } from '../api/movies';
import HeroBanner from '../components/home/HeroBanner';
import MovieListSection from '../components/home/MovieListSection';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function HomePage() {
  const {
    data: nowShowing = [],
    isLoading: loadingNow,
  } = useQuery({
    queryKey: ['movies', 'now-showing'],
    queryFn: movieApi.getNowShowing,
  });

  const {
    data: comingSoon = [],
    isLoading: loadingComing,
  } = useQuery({
    queryKey: ['movies', 'coming-soon'],
    queryFn: movieApi.getComingSoon,
  });

  if (loadingNow && loadingComing) {
    return <LoadingSpinner text="Đang tải danh sách phim chiếu rạp..." />;
  }

  return (
    <div className="min-h-screen">
      <HeroBanner movies={nowShowing.length > 0 ? nowShowing : comingSoon} />
      <MovieListSection nowShowing={nowShowing} comingSoon={comingSoon} />
    </div>
  );
}
