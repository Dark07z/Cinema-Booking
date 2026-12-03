import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { showtimeApi } from '../api/showtimes';
import { bookingApi } from '../api/bookings';
import { paymentApi } from '../api/payment';
import { useAuthStore } from '../store/authStore';
import { getSocket } from '../utils/socket';
import BookingHeader from '../components/booking/BookingHeader';
import SeatMap from '../components/booking/SeatMap';
import BookingSidebar from '../components/booking/BookingSidebar';
import SeatHoldTimer from '../components/booking/SeatHoldTimer';
import ConcessionPicker from '../components/booking/ConcessionPicker';
import BookingPaymentStep from '../components/booking/BookingPaymentStep';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { MAX_SEATS_PER_BOOKING, FNB_ITEMS, LOYALTY_POINT_RATE } from '../constants/booking';

export default function BookingPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();

  const [selectedSeats, setSelectedSeats] = useState([]);
  const [hasEditedSeats, setHasEditedSeats] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [dismissedPendingId, setDismissedPendingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirectingVnpay, setIsRedirectingVnpay] = useState(false);

  const [fnbCart, setFnbCart] = useState({});
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false);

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

  const pendingBooking =
    seatData?.myPendingBooking && seatData.myPendingBooking._id !== dismissedPendingId
      ? seatData.myPendingBooking
      : null;

  const activeBooking = createdBooking || pendingBooking;

  const restoredSeats = useMemo(() => {
    return (pendingBooking?.seats || []).map((s) => ({
      _id: s.seatId,
      code: s.code,
      price: s.price,
    }));
  }, [pendingBooking]);

  const activeSelectedSeats =
    hasEditedSeats || selectedSeats.length > 0 ? selectedSeats : restoredSeats;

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

  const fnbTotalPrice = Object.entries(fnbCart).reduce((sum, [itemId, qty]) => {
    const item = FNB_ITEMS.find((f) => f.id === itemId);
    return sum + (item ? item.price * qty : 0);
  }, 0);

  const rawGrandTotal = ticketTotalPrice + fnbTotalPrice;

  const handleUpdateFnbQty = (itemId, delta) => {
    setFnbCart((prev) => {
      const current = prev[itemId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const handleConfirmSeats = async () => {
    if (!isAuthenticated) {
      toast.error('Vui lòng đăng nhập để tiến hành giữ ghế và thanh toán.');
      navigate(`/login?redirect=/booking/${showtimeId}`);
      return;
    }

    if (activeSelectedSeats.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 ghế.');
      return;
    }

    setIsSubmitting(true);
    try {
      const seatCodes = activeSelectedSeats.map((s) => s.code);
      const res = await bookingApi.createBooking({ showtimeId, seats: seatCodes });

      if (res.success && res.data) {
        setCreatedBooking(res.data);
        setSelectedSeats(activeSelectedSeats);
        setHasEditedSeats(true);
        setCurrentStep(2);
        toast.success(res.message || 'Giữ ghế thành công! Bạn có muốn dùng thêm bắp nước không?');
      }
    } catch (err) {
      const errData = err.response?.data;
      if (err.response?.status === 409) {
        const conflictSeats = errData?.conflictSeats?.join(', ') || 'Ghế bạn chọn';
        toast.error(`${conflictSeats} đã vừa có người khác đặt trước! Vui lòng chọn ghế khác.`);
        refetchSeats();
        setSelectedSeats([]);
        setHasEditedSeats(true);
      } else {
        toast.error(errData?.message || 'Không thể giữ ghế. Vui lòng thử lại sau.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplyVoucher = (e) => {
    e.preventDefault();
    const cleanCode = voucherCode.trim().toUpperCase();
    if (!cleanCode) return;

    if (cleanCode === 'NCCVIP') {
      const discount = Math.round(ticketTotalPrice * 0.15);
      setAppliedVoucher({ code: cleanCode, discount, desc: 'Giảm 15% tiền vé xem phim (VIP)' });
      toast.success('Đã áp dụng mã giảm giá NCCVIP thành công!');
    } else if (cleanCode === 'CHAOBANMOI') {
      const discount = Math.min(20000, rawGrandTotal);
      setAppliedVoucher({ code: cleanCode, discount, desc: 'Giảm 20.000đ mừng bạn mới' });
      toast.success('Đã áp dụng mã CHAOBANMOI giảm 20.000đ!');
    } else if (cleanCode === 'NCCLOVE') {
      const discount = Math.min(10000, rawGrandTotal);
      setAppliedVoucher({ code: cleanCode, discount, desc: 'Giảm 10.000đ tri ân khán giả' });
      toast.success('Đã áp dụng mã NCCLOVE giảm 10.000đ!');
    } else {
      toast.error('Mã giảm giá không hợp lệ hoặc đã hết hạn.');
    }
  };

  const maxUsablePoints = Math.min(
    user?.loyaltyPoints || 0,
    Math.floor(rawGrandTotal / 2 / LOYALTY_POINT_RATE)
  );
  const loyaltyDiscount = useLoyaltyPoints ? maxUsablePoints * LOYALTY_POINT_RATE : 0;
  const voucherDiscount = appliedVoucher?.discount || 0;
  const totalDiscount = loyaltyDiscount + voucherDiscount;
  const finalGrandTotal = Math.max(0, rawGrandTotal - totalDiscount);

  const handleProceedPayment = async () => {
    if (!activeBooking?._id) return;

    setIsRedirectingVnpay(true);
    try {
      const concessions = Object.entries(fnbCart).map(([id, qty]) => {
        const item = FNB_ITEMS.find((f) => f.id === id);
        return { id, name: item?.name || id, price: item?.price || 0, quantity: qty };
      });

      const res = await paymentApi.createVnpayUrl(activeBooking._id, {
        concessions,
        discount: {
          voucherCode: appliedVoucher?.code || null,
          pointsUsed: useLoyaltyPoints ? maxUsablePoints : 0,
        },
      });

      if (res.success && res.isFree) {
        toast.success(res.message || 'Đặt vé thành công!');
        navigate('/my-bookings');
        return;
      }

      if (res.success && res.paymentUrl) {
        window.location.href = res.paymentUrl;
      } else {
        toast.error(res.message || 'Không thể tạo cổng thanh toán.');
        setIsRedirectingVnpay(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi kết nối cổng thanh toán VNPay.');
      setIsRedirectingVnpay(false);
    }
  };

  const handleBackToSeatSelection = () => {
    setCurrentStep(1);
    refetchSeats();
  };

  const handleCancelBooking = async () => {
    if (!activeBooking?._id) {
      navigate(-1);
      return;
    }

    try {
      await bookingApi.cancelBooking(activeBooking._id);
      toast.success('Đã hủy giữ ghế thành công.');
      setDismissedPendingId(activeBooking._id);
      setCreatedBooking(null);
      setCurrentStep(1);
      setSelectedSeats([]);
      setHasEditedSeats(true);
      refetchSeats();
    } catch {
      toast.error('Không thể hủy đơn đặt vé.');
    }
  };

  const handleHeaderBack = async () => {
    if (currentStep === 2) {
      handleBackToSeatSelection();
    } else if (currentStep === 3) {
      setCurrentStep(2);
    } else {
      if (activeBooking?._id) {
        try {
          await bookingApi.cancelBooking(activeBooking._id);
        } catch {
          // Ignore expired booking errors when leaving
        }
      }
      navigate(-1);
    }
  };

  const handleHoldExpired = () => {
    toast.error('Đã hết thời gian 7 phút tạm giữ ghế! Ghế của bạn đã được giải phóng.');
    setDismissedPendingId(activeBooking?._id || null);
    setCreatedBooking(null);
    setCurrentStep(1);
    setSelectedSeats([]);
    setHasEditedSeats(true);
    refetchSeats();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-screen">
      <BookingHeader
        currentStep={currentStep}
        onBack={handleHeaderBack}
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
              isSubmitting={isSubmitting}
              onConfirmSeats={handleConfirmSeats}
            />
          </div>
        </div>
      )}

      {currentStep === 2 && activeBooking && (
        <div className="space-y-6">
          <SeatHoldTimer
            expiresAt={activeBooking.expiresAt}
            onExpire={handleHoldExpired}
          />
          <ConcessionPicker
            fnbCart={fnbCart}
            fnbTotalPrice={fnbTotalPrice}
            ticketTotalPrice={ticketTotalPrice}
            onUpdateQty={handleUpdateFnbQty}
            onBack={handleBackToSeatSelection}
            onProceed={() => setCurrentStep(3)}
          />
        </div>
      )}

      {currentStep === 3 && activeBooking && (
        <div className="max-w-2xl mx-auto space-y-6">
          <SeatHoldTimer
            expiresAt={activeBooking.expiresAt}
            onExpire={handleHoldExpired}
          />
          <BookingPaymentStep
            booking={activeBooking}
            movie={movie}
            showtime={showtime}
            cinema={cinema}
            studio={studio}
            selectedSeats={activeSelectedSeats}
            ticketTotalPrice={ticketTotalPrice}
            fnbTotalPrice={fnbTotalPrice}
            voucherCode={voucherCode}
            setVoucherCode={setVoucherCode}
            onApplyVoucher={handleApplyVoucher}
            appliedVoucher={appliedVoucher}
            user={user}
            useLoyaltyPoints={useLoyaltyPoints}
            setUseLoyaltyPoints={setUseLoyaltyPoints}
            maxUsablePoints={maxUsablePoints}
            loyaltyDiscount={loyaltyDiscount}
            finalGrandTotal={finalGrandTotal}
            isRedirectingVnpay={isRedirectingVnpay}
            onProceedPayment={handleProceedPayment}
            onBack={() => setCurrentStep(2)}
            onCancelBooking={handleCancelBooking}
          />
        </div>
      )}
    </div>
  );
}
