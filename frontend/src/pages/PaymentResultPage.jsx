import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { paymentApi } from '../api/payment';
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

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 min-h-screen">
      <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-border-subtle text-center space-y-2">
        <h1 className="text-2xl font-extrabold text-ink">
          {result?.success ? 'Thanh Toán Thành Công!' : 'Thanh Toán Thất Bại'}
        </h1>
        <p className="text-sm text-ink-soft">
          {result?.message || error || 'Giao dịch của bạn đã kết thúc.'}
        </p>
      </div>
    </div>
  );
}
