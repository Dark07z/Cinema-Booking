import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { CheckCircle2, Home, Ticket, XCircle } from 'lucide-react';
import { paymentApi } from '../api/payment';
import TicketCard from '../components/booking/TicketCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function PaymentResultPage() {
  const location = useLocation();
  const [loading, setLoading] = useState(() => Boolean(location.search));
  const [result, setResult] = useState(null);
  const [error, setError] = useState(() =>
    location.search ? null : 'Không tìm thấy thông tin phản hồi từ cổng thanh toán.'
  );

  useEffect(() => {
    if (!location.search) return;

    let isMounted = true;
    const verifyPayment = async () => {
      try {
        const data = await paymentApi.verifyVnpayReturn(location.search);
        if (isMounted) setResult(data);
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || 'Không thể xác thực kết quả thanh toán.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    verifyPayment();

    return () => {
      isMounted = false;
    };
  }, [location.search]);

  if (loading) {
    return <LoadingSpinner text="Đang xác thực kết quả thanh toán với VNPay..." />;
  }

  const isSuccess = Boolean(result?.success);
  const transaction = result?.transaction;
  const booking = transaction?.bookingId;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 min-h-screen space-y-8">
      <div
        className={`p-6 sm:p-8 rounded-3xl border text-center space-y-4 ${
          isSuccess
            ? 'bg-emerald-950/20 border-success/40 text-emerald-300'
            : 'bg-rose-950/20 border-brand-hover/40 text-rose-300'
        }`}
      >
        <div className="flex justify-center">
          {isSuccess ? (
            <div className="p-4 rounded-full bg-success/20 border border-success/40">
              <CheckCircle2 className="w-12 h-12 text-success" />
            </div>
          ) : (
            <div className="p-4 rounded-full bg-brand-hover/20 border border-brand-hover/40">
              <XCircle className="w-12 h-12 text-brand-ink" />
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            {isSuccess ? 'Thanh Toán Thành Công!' : 'Thanh Toán Thất Bại'}
          </h1>
          <p className="text-sm text-ink-soft mt-2 max-w-md mx-auto">
            {result?.message || error || 'Giao dịch của bạn đã kết thúc.'}
          </p>
        </div>

        {transaction && (
          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-slate-900/60 border border-border-strong text-xs text-ink-soft">
            <span>
              Mã GD VNPay: <strong>{transaction.vnpayTransactionNo || 'N/A'}</strong>
            </span>
            <span>•</span>
            <span>
              Ngân hàng: <strong>{transaction.vnpayBankCode || 'VNPay'}</strong>
            </span>
          </div>
        )}
      </div>

      {isSuccess && booking && (
        <div className="space-y-4">
          <div className="text-center">
            <h3 className="text-base font-bold text-ink uppercase tracking-wider">
              Vé Điện Tử Của Bạn
            </h3>
            <p className="text-xs text-ink-muted">
              Vui lòng chụp màn hình hoặc xuất trình vé này tại cửa vào rạp chiếu
            </p>
          </div>

          <TicketCard booking={booking} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
        <Link
          to={isSuccess ? '/my-bookings' : '/movies'}
          className="px-6 py-3 rounded-xl font-bold text-sm bg-brand hover:bg-brand-hover text-ink shadow-lg shadow-brand/30 transition-all flex items-center gap-2"
        >
          <Ticket className="w-4 h-4" />
          <span>{isSuccess ? 'Xem Tất Cả Vé Của Tôi' : 'Thử Đặt Lại Suất Khác'}</span>
        </Link>
        <Link
          to="/"
          className="px-6 py-3 rounded-xl font-semibold text-sm bg-elevated-hover hover:bg-border-strong text-ink border border-border-strong transition-all flex items-center gap-2"
        >
          <Home className="w-4 h-4" />
          <span>Về Trang Chủ</span>
        </Link>
      </div>
    </div>
  );
}
