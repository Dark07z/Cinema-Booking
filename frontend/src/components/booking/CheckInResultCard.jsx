import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Film,
  RotateCcw,
  ShieldCheck,
  Ticket,
  User,
  XCircle,
} from 'lucide-react';
import { formatCurrency, formatDateWithDay } from '../../utils/formatters';

export default function CheckInResultCard({
  booking = {},
  isAlreadyCheckedIn = false,
  isConfirmed = false,
  isCheckInSuccess = false,
  isCheckingIn = false,
  onConfirmCheckIn,
  onReset,
}) {
  const movie = booking?.showtimeId?.movieId || {};
  const studio = booking?.showtimeId?.studioId || {};
  const cinema = booking?.showtimeId?.bioskopId || {};
  const showtime = booking?.showtimeId || {};
  const customer = booking?.userId || {};

  const isSuccessBanner = isCheckInSuccess && !isAlreadyCheckedIn;
  const canCheckIn =
    isConfirmed && !isAlreadyCheckedIn && !isCheckInSuccess && !booking?.checkIn?.isDone;

  const checkInDateObj = booking.checkIn?.time ? new Date(booking.checkIn.time) : null;
  const formattedCheckInTime = checkInDateObj
    ? checkInDateObj.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;
  const formattedCheckInDate = checkInDateObj ? checkInDateObj.toLocaleDateString('vi-VN') : null;

  return (
    <div className="space-y-6">
      <div
        className={`p-6 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isAlreadyCheckedIn
            ? 'bg-rose-950/40 border-brand-hover/60 text-rose-300'
            : isSuccessBanner || canCheckIn
            ? 'bg-emerald-950/30 border-success/50 text-emerald-300'
            : 'bg-amber-950/30 border-warning/50 text-amber-300'
        }`}
      >
        <div className="flex items-start gap-4">
          {isAlreadyCheckedIn ? (
            <AlertTriangle className="w-10 h-10 text-brand-ink shrink-0 mt-1" />
          ) : isSuccessBanner || canCheckIn ? (
            <CheckCircle2 className="w-10 h-10 text-success shrink-0 mt-1" />
          ) : (
            <XCircle className="w-10 h-10 text-warning shrink-0 mt-1" />
          )}

          <div>
            <h3 className="text-xl font-extrabold uppercase tracking-tight">
              {isAlreadyCheckedIn
                ? 'CẢNH BÁO: VÉ ĐÃ ĐƯỢC SỬ DỤNG'
                : isSuccessBanner
                ? 'CHECK-IN THÀNH CÔNG - MỜI KHÁCH VÀO RẠP'
                : canCheckIn
                ? 'VÉ HỢP LỆ - SẴN SÀNG VÀO RẠP'
                : `VÉ KHÔNG HỢP LỆ [${booking.status?.toUpperCase() || 'UNKNOWN'}]`}
            </h3>
            <p className="text-xs mt-1.5 opacity-90">
              {isAlreadyCheckedIn ? (
                <span className="flex items-center gap-1.5 font-bold text-rose-200">
                  <Clock className="w-3.5 h-3.5" />
                  Đã check-in lúc {formattedCheckInTime} ngày {formattedCheckInDate}. Không cho phép vào lại!
                </span>
              ) : isSuccessBanner ? (
                <span>
                  Vé đã được xác nhận và khóa chống tái sử dụng
                  {formattedCheckInTime ? ` lúc ${formattedCheckInTime} ngày ${formattedCheckInDate}` : ''}.
                </span>
              ) : canCheckIn ? (
                'Vé đã thanh toán thành công và chưa soát vé. Hãy bấm "Xác Nhận Check-In" để ghi nhận khách vào phòng chiếu.'
              ) : (
                'Đơn vé chưa thanh toán hoặc đã bị hủy/hết hạn. Tuyệt đối không cho phép vào phòng chiếu.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
          {canCheckIn && (
            <button
              type="button"
              onClick={onConfirmCheckIn}
              disabled={isCheckingIn}
              className="px-5 py-3 rounded-2xl font-black text-xs bg-success hover:bg-emerald-400 disabled:opacity-50 text-slate-950 shadow-lg shadow-success/30 transition-all flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isCheckingIn ? 'Đang xác nhận...' : 'Xác Nhận Check-In'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            className="px-4 py-3 rounded-2xl font-bold text-xs bg-white/10 hover:bg-white/20 text-ink border border-white/20 transition-all flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Soát vé tiếp theo</span>
          </button>
        </div>
      </div>

      <div className="bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <div>
            <span className="text-xs text-ink-muted block">Mã đơn đặt vé:</span>
            <span className="font-mono text-2xl font-black text-brand-ink tracking-wider">
              {booking.bookingCode}
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs text-ink-muted block">Tổng thanh toán:</span>
            <span className="font-extrabold text-ink text-lg">
              {formatCurrency(booking.totalPrice)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-ink-soft">
          <div className="p-4 rounded-2xl bg-elevated border border-border-subtle space-y-2">
            <span className="text-ink-muted flex items-center gap-1.5 font-bold uppercase text-[11px]">
              <Film className="w-3.5 h-3.5 text-brand-ink" />
              <span>Thông Tin Phim</span>
            </span>
            <p className="text-base font-extrabold text-ink">{movie.title}</p>
            <p className="text-ink-muted">
              Suất chiếu: <strong className="text-brand-ink">{showtime.startTime}</strong> ({showtime.format || '2D'}) -{' '}
              {formatDateWithDay(showtime.date)}
            </p>
            <p className="text-ink-muted">
              Phòng chiếu: <strong className="text-ink">{studio.name || 'Phòng 1'}</strong> -{' '}
              {cinema.name}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-elevated border border-border-subtle space-y-2">
            <span className="text-ink-muted flex items-center gap-1.5 font-bold uppercase text-[11px]">
              <Ticket className="w-3.5 h-3.5 text-warning" />
              <span>Ghế & Khách Hàng</span>
            </span>
            <div>
              <span className="text-ink-muted block mb-1">Ghế ngồi:</span>
              <div className="flex flex-wrap gap-1.5">
                {booking.seats?.map((s) => (
                  <span
                    key={s.code}
                    className="px-2.5 py-1 rounded-lg text-xs font-black bg-brand text-ink shadow-sm"
                  >
                    {s.code}
                  </span>
                ))}
              </div>
            </div>
            {booking.concessions?.length > 0 && (
              <div className="pt-2 border-t border-border-subtle">
                <span className="text-ink-muted block mb-0.5">Bắp nước nhận tại quầy:</span>
                <span className="font-semibold text-amber-300">
                  {booking.concessions.map((c) => `${c.name} (x${c.quantity})`).join(', ')}
                </span>
              </div>
            )}
            <div className="pt-2 border-t border-border-subtle flex items-center gap-2 text-ink-soft">
              <User className="w-3.5 h-3.5 text-ink-muted" />
              <span>{customer.name || 'Khách vãng lai'} ({customer.phone || customer.email || 'N/A'})</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
