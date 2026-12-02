import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { showtimeApi } from '../api/showtimes';
import { useAuthStore } from '../store/authStore';
import BookingHeader from '../components/booking/BookingHeader';
import SeatMap from '../components/booking/SeatMap';
import BookingSidebar from '../components/booking/BookingSidebar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { MAX_SEATS_PER_BOOKING } from '../constants/booking';

export default function BookingPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  const [selectedSeats, setSelectedSeats] = useState([]);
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
  const seatsList = seatData?.seats || [];

  const handleToggleSeat = (seat) => {
    const isAlreadySelected = selectedSeats.some((s) => s.code === seat.code);
    if (isAlreadySelected) {
      setSelectedSeats(selectedSeats.filter((s) => s.code !== seat.code));
      return;
    }

    if (selectedSeats.length >= MAX_SEATS_PER_BOOKING) {
      toast.error(`Bạn chỉ có thể chọn tối đa ${MAX_SEATS_PER_BOOKING} ghế cho mỗi lần đặt vé.`);
      return;
    }
    setSelectedSeats([...selectedSeats, seat]);
  };

  const ticketTotalPrice = selectedSeats.reduce((sum, s) => sum + (s.price || 0), 0);

  const handleConfirmSeats = () => {
    if (!isAuthenticated) {
      toast.error('Vui lòng đăng nhập để tiến hành giữ ghế và thanh toán.');
      navigate(`/login?redirect=/booking/${showtimeId}`);
      return;
    }

    if (selectedSeats.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 ghế.');
    }
  };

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

      {currentStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
            <SeatMap
              seats={seatsList}
              selectedSeats={selectedSeats}
              onToggleSeat={handleToggleSeat}
            />
          </div>

          <div className="lg:col-span-1">
            <BookingSidebar
              selectedSeats={selectedSeats}
              showtime={showtime}
              ticketTotalPrice={ticketTotalPrice}
              isSubmitting={false}
              onConfirmSeats={handleConfirmSeats}
            />
          </div>
        </div>
      )}
    </div>
  );
}
