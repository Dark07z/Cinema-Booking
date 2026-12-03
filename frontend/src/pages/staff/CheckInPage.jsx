import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  Keyboard,
  QrCode,
  RotateCcw,
  Search,
  XCircle,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { bookingApi } from '../../api/bookings';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import CheckInResultCard from '../../components/booking/CheckInResultCard';

export default function CheckInPage() {
  const [activeMode, setActiveMode] = useState('camera');
  const [code, setCode] = useState('');
  const [booking, setBooking] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [checkInSuccess, setCheckInSuccess] = useState(false);
  const [isAlreadyCheckedIn, setIsAlreadyCheckedIn] = useState(false);
  const [notFoundError, setNotFoundError] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [autoCheckIn, setAutoCheckIn] = useState(false);

  const scannerRef = useRef(null);
  const autoCheckInRef = useRef(autoCheckIn);

  useEffect(() => {
    autoCheckInRef.current = autoCheckIn;
  }, [autoCheckIn]);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === 2) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors when QR element is already unmounted
      }
      scannerRef.current = null;
    }
  }, []);

  const handleConfirmCheckIn = useCallback(async (targetBooking) => {
    const targetCode = targetBooking?.bookingCode;
    if (!targetCode) return;

    setIsCheckingIn(true);
    try {
      const res = await bookingApi.checkInBooking(targetCode);
      setBooking(res.data);
      setCheckInSuccess(true);
      setIsAlreadyCheckedIn(false);
      toast.success(res.message || 'Check-in thành công!');
    } catch (err) {
      const status = err.response?.status;
      const resData = err.response?.data;
      if (status === 409) {
        setIsAlreadyCheckedIn(true);
        if (resData?.data) {
          setBooking(resData.data);
        }
        toast.error(resData?.message || 'Cảnh báo: Vé này đã được check-in trước đó!', {
          duration: 6000,
        });
      } else {
        toast.error(resData?.message || 'Lỗi khi xác nhận check-in.');
      }
    } finally {
      setIsCheckingIn(false);
    }
  }, []);

  const verifyTicket = useCallback(
    async (searchCode) => {
      const cleaned = searchCode?.trim().toUpperCase();
      if (!cleaned) {
        toast.error('Vui lòng nhập hoặc quét mã đặt vé.');
        return;
      }

      await stopScanner();
      setNotFoundError(null);
      setBooking(null);
      setCheckInSuccess(false);
      setIsAlreadyCheckedIn(false);
      setIsSearching(true);

      try {
        const data = await bookingApi.getBookingByCode(cleaned);
        setBooking(data);

        if (data.checkIn?.isDone) {
          setIsAlreadyCheckedIn(true);
          toast.error('Cảnh báo: Vé này đã được check-in trước đó!', { duration: 5000 });
        } else if (autoCheckInRef.current && data.status === 'confirmed') {
          await handleConfirmCheckIn(data);
        }
      } catch (err) {
        const msg = err.response?.data?.message || `Không tìm thấy đơn đặt vé với mã: ${cleaned}`;
        setNotFoundError(msg);
        toast.error(msg);
      } finally {
        setIsSearching(false);
      }
    },
    [stopScanner, handleConfirmCheckIn]
  );

  useEffect(() => {
    if (activeMode !== 'camera' || booking || notFoundError) {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      const readerEl = document.getElementById('qr-reader');
      if (!readerEl) return;

      try {
        const html5QrCode = new Html5Qrcode('qr-reader');
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
          },
          async (decodedText) => {
            if (cancelled) return;
            await stopScanner();
            const cleaned = decodedText.trim().toUpperCase();
            if (!cleaned) return;
            setCode(cleaned);
            toast.success(`Đã quét mã: ${cleaned}`);
            await verifyTicket(cleaned);
          },
          () => {}
        );

        if (cancelled) {
          await stopScanner();
        } else {
          setCameraError(null);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Không thể truy cập camera. Vui lòng cấp quyền camera hoặc chuyển sang chế độ nhập mã thủ công.'
          );
        }
      }
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopScanner();
    };
  }, [activeMode, booking, notFoundError, stopScanner, verifyTicket]);

  const handleModeChange = (mode) => {
    setCameraError(null);
    if (mode !== 'camera') {
      stopScanner();
    }
    setActiveMode(mode);
  };

  const handleReset = () => {
    setCode('');
    setBooking(null);
    setNotFoundError(null);
    setCheckInSuccess(false);
    setIsAlreadyCheckedIn(false);
    setCameraError(null);
  };

  const handleManualSearch = (e) => {
    e.preventDefault();
    verifyTicket(code);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-ink tracking-tight flex items-center gap-3">
            <QrCode className="w-8 h-8 text-success" />
            <span>Soát Vé Cửa Rạp (Check-in)</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Dành riêng cho Nhân viên (Staff): Quét mã QR hoặc nhập mã vé để xác thực và khóa vé chống tái sử dụng.
          </p>
        </div>

        <label className="flex items-center gap-2 cursor-pointer bg-surface border border-border-subtle px-3.5 py-2 rounded-xl shrink-0 self-start sm:self-auto">
          <input
            type="checkbox"
            checked={autoCheckIn}
            onChange={(e) => setAutoCheckIn(e.target.checked)}
            className="w-4 h-4 rounded accent-success bg-elevated-hover border-border-strong"
          />
          <div className="text-xs">
            <span className="font-bold text-ink flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-warning" />
              Tự Động Check-in
            </span>
            <span className="text-[10px] text-ink-muted block">Vào rạp ngay khi quét</span>
          </div>
        </label>
      </div>

      <div className="flex items-center gap-2 mb-6 p-1.5 rounded-2xl bg-surface border border-border-subtle max-w-sm">
        <button
          type="button"
          onClick={() => handleModeChange('camera')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeMode === 'camera'
              ? 'bg-emerald-600 text-ink shadow-md shadow-emerald-600/30'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>Quét Bằng Camera</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('manual')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeMode === 'manual'
              ? 'bg-emerald-600 text-ink shadow-md shadow-emerald-600/30'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Keyboard className="w-4 h-4" />
          <span>Nhập Mã Thủ Công</span>
        </button>
      </div>

      {activeMode === 'camera' && !booking && !notFoundError && !isSearching && (
        <div className="bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-xl mb-8 flex flex-col items-center">
          {cameraError ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-rose-950/40 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <p className="text-sm text-rose-300 max-w-md">{cameraError}</p>
              <button
                type="button"
                onClick={() => handleModeChange('manual')}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-success text-ink text-xs font-bold transition-colors"
              >
                Chuyển Sang Nhập Mã Thủ Công
              </button>
            </div>
          ) : (
            <>
              <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-success/50 relative bg-black min-h-[240px] flex items-center justify-center">
                <div id="qr-reader" className="w-full" />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 text-[10px] text-success font-mono flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-success animate-ping" />
                  <span>Camera Sẵn Sàng</span>
                </div>
              </div>
              <p className="text-xs text-ink-muted mt-4 text-center">
                Hướng camera của thiết bị vào mã QR trên vé điện tử của khách hàng.
              </p>
            </>
          )}
        </div>
      )}

      {activeMode === 'manual' && (
        <div className="bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-xl mb-8">
          <form onSubmit={handleManualSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Nhập mã vé (VD: BK-20261107-ABC123)..."
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-elevated border border-border-strong text-base font-mono font-bold text-ink placeholder-ink-muted uppercase tracking-wider focus:outline-none focus:border-success"
              />
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="px-8 py-3.5 rounded-2xl font-bold text-sm bg-emerald-600 hover:bg-success text-ink shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50 shrink-0 flex items-center justify-center gap-2"
            >
              {isSearching ? (
                <div className="w-5 h-5 border-2 border-ink border-t-transparent rounded-full animate-spin" />
              ) : (
                'Kiểm Tra Vé'
              )}
            </button>
          </form>
        </div>
      )}

      {isSearching && (
        <div className="py-12">
          <LoadingSpinner text="Đang truy xuất thông tin vé từ hệ thống..." />
        </div>
      )}

      {notFoundError && !isSearching && (
        <div className="bg-rose-950/30 border border-rose-500/40 rounded-3xl p-8 text-center mb-8">
          <XCircle className="w-16 h-16 text-rose-400 mx-auto mb-3" />
          <h3 className="text-xl font-bold text-ink mb-2">Không Hợp Lệ / Không Tìm Thấy</h3>
          <p className="text-sm text-rose-300 mb-6">{notFoundError}</p>
          <button
            type="button"
            onClick={handleReset}
            className="px-6 py-2.5 rounded-xl bg-elevated hover:bg-elevated-hover text-ink text-xs font-bold border border-border-strong transition-colors inline-flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Quét Hoặc Nhập Lại</span>
          </button>
        </div>
      )}

      {booking && !isSearching && (
        <CheckInResultCard
          booking={booking}
          isAlreadyCheckedIn={isAlreadyCheckedIn}
          isConfirmed={booking.status === 'confirmed'}
          isCheckInSuccess={checkInSuccess}
          isCheckingIn={isCheckingIn}
          onConfirmCheckIn={() => handleConfirmCheckIn(booking)}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
