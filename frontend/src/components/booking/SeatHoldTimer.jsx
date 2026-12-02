import { useState, useEffect, useRef } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

function getRemainingSeconds(expiresAt, now) {
  if (!expiresAt) return 0;
  const targetTime = new Date(expiresAt).getTime();
  return Math.max(0, Math.floor((targetTime - now) / 1000));
}

export default function SeatHoldTimer({ expiresAt, onExpire }) {
  const [now, setNow] = useState(() => Date.now());
  const expiredRef = useRef(false);

  const timeLeft = getRemainingSeconds(expiresAt, now);

  useEffect(() => {
    expiredRef.current = false;
  }, [expiresAt]);

  useEffect(() => {
    if (!expiresAt) return;

    const targetTime = new Date(expiresAt).getTime();

    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);

      if (current >= targetTime && !expiredRef.current) {
        expiredRef.current = true;
        clearInterval(interval);
        onExpire?.();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const isLowTime = timeLeft < 120;

  return (
    <div
      className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all ${
        isLowTime
          ? 'bg-rose-950/60 border-brand-hover/70 text-rose-300 animate-pulse'
          : 'bg-amber-950/40 border-warning/50 text-amber-300'
      }`}
    >
      {isLowTime ? (
        <AlertTriangle className="w-5 h-5 text-brand-ink shrink-0" />
      ) : (
        <Clock className="w-5 h-5 text-warning shrink-0" />
      )}
      <div className="text-xs">
        <span className="text-ink-soft">Thời gian giữ ghế còn lại: </span>
        <span className="font-mono font-extrabold text-sm tracking-wider">
          {formattedTime}
        </span>
      </div>
    </div>
  );
}
