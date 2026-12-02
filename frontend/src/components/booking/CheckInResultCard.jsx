import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export default function CheckInResultCard({
  booking = {},
  isAlreadyCheckedIn = false,
  isConfirmed = false,
  isCheckingIn = false,
  onConfirmCheckIn,
  onReset,
}) {
  return (
    <div className="space-y-6">
      <div
        className={`p-6 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isAlreadyCheckedIn
            ? 'bg-rose-950/40 border-brand-hover/60 text-rose-300'
            : isConfirmed
            ? 'bg-emerald-950/30 border-success/50 text-emerald-300'
            : 'bg-amber-950/30 border-warning/50 text-amber-300'
        }`}
      >
        <div className="flex items-start gap-4">
          {isAlreadyCheckedIn ? (
            <AlertTriangle className="w-10 h-10 text-brand-ink shrink-0 mt-1" />
          ) : isConfirmed ? (
            <CheckCircle2 className="w-10 h-10 text-success shrink-0 mt-1" />
          ) : (
            <XCircle className="w-10 h-10 text-warning shrink-0 mt-1" />
          )}

          <div>
            <h3 className="text-xl font-extrabold uppercase tracking-tight">
              {isAlreadyCheckedIn
                ? 'CẢNH BÁO: VÉ ĐÃ ĐƯỢC SỬ DỤNG'
                : isConfirmed
                ? 'VÉ HỢP LỆ - SẴN SÀNG VÀO RẠP'
                : `VÉ KHÔNG HỢP LỆ [${booking.status?.toUpperCase() || 'UNKNOWN'}]`}
            </h3>
            <p className="text-xs mt-1.5 opacity-90">
              {isAlreadyCheckedIn ? (
                <span className="flex items-center gap-1.5 font-bold text-rose-200">
                  <Clock className="w-3.5 h-3.5" />
                  Đã check-in lúc{' '}
                  {new Date(booking.checkIn?.time).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}{' '}
                  ngày {new Date(booking.checkIn?.time).toLocaleDateString('vi-VN')}. Không cho phép vào lại!
                </span>
              ) : isConfirmed ? (
                'Vé đã thanh toán thành công và chưa soát vé. Hãy bấm "Xác Nhận Check-In" để ghi nhận khách vào phòng chiếu.'
              ) : (
                'Đơn vé chưa thanh toán hoặc đã bị hủy/hết hạn. Tuyệt đối không cho phép vào phòng chiếu.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
          {isConfirmed && !isAlreadyCheckedIn && (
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
    </div>
  );
}
