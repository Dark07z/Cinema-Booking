import { useState } from 'react';
import { Camera, Keyboard, QrCode, Search, Zap } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CheckInPage() {
  const [activeMode, setActiveMode] = useState('camera');
  const [code, setCode] = useState('');
  const [autoCheckIn, setAutoCheckIn] = useState(false);

  const handleManualSearch = (e) => {
    e.preventDefault();
    if (!code.trim()) {
      toast.error('Vui lòng nhập mã đặt vé.');
    }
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
            Dành cho Nhân viên & Quản trị: Quét mã QR hoặc nhập mã vé để xác thực và khóa vé chống tái sử dụng.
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
          onClick={() => setActiveMode('camera')}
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
          onClick={() => setActiveMode('manual')}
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

      {activeMode === 'camera' && (
        <div className="bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-xl mb-8 flex flex-col items-center">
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
              className="px-8 py-3.5 rounded-2xl font-bold text-sm bg-emerald-600 hover:bg-success text-ink shadow-lg shadow-emerald-600/30 transition-all shrink-0 flex items-center justify-center gap-2"
            >
              Kiểm Tra Vé
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
