import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { showtimeApi } from '../api/showtimes';
import { useAuthStore } from '../store/authStore';
import { getSocket } from '../utils/socket';
import BookingHeader from '../components/booking/BookingHeader';
import SeatMap from '../components/booking/SeatMap';
import BookingSidebar from '../components/booking/BookingSidebar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { MAX_SEATS_PER_BOOKING } from '../constants/booking';

export default function BookingPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();

  const [selectedSeats, setSelectedSeats] = useState([]);
  const [hasEditedSeats, setHasEditedSeats] = useState(false);
  const [currentStep] = useState(1);

  const currentUserId = user?._id || user?.id;

  const { data: showtime, isLoading: loadingShowtime } = useQuery({
    queryKey: ['showtime', showtimeId],
    queryFn: () => showtimeApi.getShowtimeById(showtimeId),
  });

  const {
    data: seatData,
    isLoading: loadingSeats,
    refetch: refetchSeats,
  } = useQuery({
    queryKey: ['showtime-seats', showtimeId],
    queryFn: () => showtimeApi.getSeatAvailability(showtimeId),
    refetchInterval: currentStep === 1 ? 30000 : false,
  });

  useEffect(() => {
    if (!showtimeId) return;

    const socket = getSocket();
    socket.emit('join_showtime', showtimeId);

    const handleSeatUpdate = (payload) => {
      refetchSeats();

      if (payload?.type === 'SEATS_LOCKED' && payload.userId !== currentUserId) {
        const lockedCodes = payload.seats?.map((s) => s.code) || [];
        setSelectedSeats((prev) => {
          const conflicts = prev.filter((s) => lockedCodes.includes(s.code));
          if (conflicts.length > 0) {
            toast.error(
              `Ghế ${conflicts.map((c) => c.code).join(', ')} vừa có người khác giữ chỗ!`,
              { id: 'seat-conflict' }
            );
            return prev.filter((s) => !lockedCodes.includes(s.code));
          }
          return prev;
        });
      }
    };

    socket.on('seat_updated', handleSeatUpdate);

    return () => {
      socket.emit('leave_showtime', showtimeId);
      socket.off('seat_updated', handleSeatUpdate);
    };
  }, [showtimeId, refetchSeats, currentUserId]);

  const restoredSeats = useMemo(() => {
    return (seatData?.myPendingBooking?.seats || []).map((s) => ({
      _id: s.seatId,
      code: s.code,
      price: s.price,
    }));
  }, [seatData?.myPendingBooking]);

  const activeSelectedSeats = hasEditedSeats || selectedSeats.length > 0
    ? selectedSeats
    : restoredSeats;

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
    const baseSelection = activeSelectedSeats;
    const isAlreadySelected = baseSelection.some((s) => s.code === seat.code);
    setHasEditedSeats(true);

    if (isAlreadySelected) {
      setSelectedSeats(baseSelection.filter((s) => s.code !== seat.code));
      return;
    }

    if (baseSelection.length >= MAX_SEATS_PER_BOOKING) {
      toast.error(`Bạn chỉ có thể chọn tối đa ${MAX_SEATS_PER_BOOKING} ghế cho mỗi lần đặt vé.`);
      return;
    }
    setSelectedSeats([...baseSelection, seat]);
  };

  const ticketTotalPrice = activeSelectedSeats.reduce((sum, s) => sum + (s.price || 0), 0);

  const handleConfirmSeats = () => {
    if (!isAuthenticated) {
      toast.error('Vui lòng đăng nhập để tiến hành giữ ghế và thanh toán.');
      navigate(`/login?redirect=/booking/${showtimeId}`);
      return;
    }

    if (activeSelectedSeats.length === 0) {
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
              selectedSeats={activeSelectedSeats}
              onToggleSeat={handleToggleSeat}
            />
          </div>

          <div className="lg:col-span-1">
            <BookingSidebar
              selectedSeats={activeSelectedSeats}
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
