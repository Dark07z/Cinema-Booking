import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { showtimeApi } from '../api/showtimes';
import BookingHeader from '../components/booking/BookingHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function BookingPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();
  const [currentStep] = useState(1);

  const { data: showtime, isLoading: loadingShowtime } = useQuery({
    queryKey: ['showtime', showtimeId],
    queryFn: () => showtimeApi.getShowtimeById(showtimeId),
  });

  const { data: seatData, isLoading: loadingSeats } = useQuery({
    queryKey: ['showtime-seats', showtimeId],
    queryFn: () => showtimeApi.getSeatAvailability(showtimeId),
    refetchInterval: currentStep === 1 ? 30000 : false,
  });

  if (loadingShowtime || loadingSeats) {
    return <LoadingSpinner text="Đang tải sơ đồ phòng chiếu..." />;
  }

  if (!showtime) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-ink-muted mb-4">Không tìm thấy thông tin suất chiếu này.</p>
        <Link to="/movies" className="text-brand-ink font-semibold hover:underline">
          Quay lại danh sách phim
        </Link>
      </div>
    );
  }

  const movie = showtime.movieId || {};
  const studio = showtime.studioId || {};
  const cinema = showtime.bioskopId || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-screen">
      <BookingHeader
        currentStep={currentStep}
        onBack={() => navigate(-1)}
        movie={movie}
        showtime={showtime}
        cinema={cinema}
        studio={studio}
      />

      <div className="p-6 rounded-2xl bg-surface border border-border-subtle text-sm text-ink-muted">
        Phòng chiếu có {seatData?.seats?.length || 0} ghế.
      </div>
    </div>
  );
}
