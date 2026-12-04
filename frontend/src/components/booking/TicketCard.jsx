import { useState } from 'react';
import { Check, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { bookingApi } from '../../api/bookings';
import { formatCurrency, formatDateWithDay } from '../../utils/formatters';
import AgeBadge from '../common/AgeBadge';

function getStatusBadge(status) {
  switch (status) {
    case 'confirmed':
      return 'bg-success/20 text-emerald-400 border-success/40';
    case 'pending':
      return 'bg-warning/20 text-amber-300 border-warning/40';
    case 'cancelled':
      return 'bg-brand-hover/20 text-brand-ink border-brand-hover/40';
    default:
      return 'bg-slate-500/20 text-ink-muted border-slate-500/40';
  }
}

function getStatusText(status) {
  switch (status) {
    case 'confirmed':
      return 'ĐÃ THANH TOÁN (HỢP LỆ)';
    case 'pending':
      return 'CHỜ THANH TOÁN';
    case 'cancelled':
      return 'ĐÃ HỦY';
    case 'expired':
      return 'HẾT HẠN GIỮ CHỖ';
    default:
      return status;
  }
}

export default function TicketCard({ booking }) {
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  if (!booking) return null;

  const showtime = booking.showtimeId || {};
  const movie = showtime.movieId || {};
  const studio = showtime.studioId || {};
  const cinema = showtime.bioskopId || {};
  const seatCodes = (booking.seats || []).map((s) => s.code || s).join(', ');

  const handleSendEmail = async () => {
    if (!booking._id || isSendingEmail) return;
    setIsSendingEmail(true);
    try {
      const res = await bookingApi.sendTicketEmail(booking._id);
      toast.success(res.message || 'Đã gửi vé điện tử qua email!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi email vé lúc này.');
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <div className="relative w-full max-w-xl mx-auto bg-surface border border-border-strong/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
      <div className="p-6 flex-1 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${getStatusBadge(
                  booking.status
                )}`}
              >
                {getStatusText(booking.status)}
              </span>
              {booking.checkIn?.isDone && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-info/20 text-sky-400 border border-info/40">
                  <Check className="w-3 h-3" />
                  <span>ĐÃ SOÁT VÉ</span>
                </span>
              )}
            </div>
            <h3 className="font-extrabold text-lg text-ink line-clamp-1">{movie.title}</h3>
          </div>
          <AgeBadge rating={movie.ageRating} />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs text-ink-soft">
          <div>
            <span className="text-ink-muted block mb-0.5">Ngày chiếu:</span>
            <span className="font-semibold text-ink">
              {formatDateWithDay(showtime.date)}
            </span>
          </div>

          <div>
            <span className="text-ink-muted block mb-0.5">Suất chiếu:</span>
            <span className="font-semibold text-brand-ink text-sm">
              {showtime.startTime} ({showtime.format || '2D'})
            </span>
          </div>

          <div>
            <span className="text-ink-muted block mb-0.5">Rạp chiếu:</span>
            <span className="font-semibold text-ink">{cinema.name || 'PTIT Cinema'}</span>
          </div>

          <div>
            <span className="text-ink-muted block mb-0.5">Phòng chiếu:</span>
            <span className="font-semibold text-ink">{studio.name || 'Phòng 1'}</span>
          </div>

          <div className="col-span-2">
            <span className="text-ink-muted block mb-0.5">Ghế ngồi:</span>
            <span className="font-extrabold text-brand-ink text-base">{seatCodes}</span>
          </div>

          {booking.concessions?.length > 0 && (
            <div className="col-span-2 pt-2 border-t border-border-subtle/60">
              <span className="text-ink-muted block mb-0.5">Bắp nước kèm theo:</span>
              <span className="font-semibold text-rose-300 text-xs">
                {booking.concessions.map((c) => `${c.name} (x${c.quantity})`).join(', ')}
              </span>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-border-subtle flex items-center justify-between">
          <div>
            <span className="text-[11px] text-ink-muted block">Tổng tiền</span>
            <span className="font-extrabold text-ink text-lg">
              {formatCurrency(booking.totalPrice)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-ink-muted block">Mã đặt vé</span>
            <span className="font-mono font-extrabold text-brand-ink text-base">
              {booking.bookingCode}
            </span>
          </div>
        </div>
      </div>

      <div className="relative hidden md:flex flex-col items-center justify-between w-6 py-3 -my-3">
        <div className="w-6 h-6 rounded-full bg-canvas -mt-3 border-b border-border-strong/80" />
        <div className="w-0.5 h-full border-r-2 border-dashed border-border-strong" />
        <div className="w-6 h-6 rounded-full bg-canvas -mb-3 border-t border-border-strong/80" />
      </div>

      <div className="p-6 bg-well border-t md:border-t-0 md:border-l border-border-subtle flex flex-col items-center justify-center text-center shrink-0 min-w-[180px]">
        <div className="p-2.5 bg-white rounded-xl shadow-md mb-2">
          <QRCodeSVG
            value={booking.bookingCode || 'PTIT-UNKNOWN'}
            size={100}
            level="H"
            includeMargin={false}
          />
        </div>
        <p className="text-[11px] font-mono text-ink-soft font-bold mb-1">
          {booking.bookingCode}
        </p>
        <p className="text-[10px] text-ink-muted max-w-[130px]">
          Xuất trình mã này tại quầy hoặc cửa soát vé
        </p>
        {booking.status === 'confirmed' && booking._id && (
          <button
            type="button"
            onClick={handleSendEmail}
            disabled={isSendingEmail}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-surface hover:bg-elevated-hover text-ink border border-border-strong disabled:opacity-50 transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-brand-ink" />
            <span>{isSendingEmail ? 'Đang gửi...' : 'Gửi vé qua email'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
