import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { AlertTriangle, Camera, Keyboard, QrCode, RotateCcw, Search, Zap } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CheckInPage() {
  const [activeMode, setActiveMode] = useState('camera');
  const [code, setCode] = useState('');
  const [autoCheckIn, setAutoCheckIn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [scannedCode, setScannedCode] = useState('');

  const scannerRef = useRef(null);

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

  useEffect(() => {
    if (activeMode !== 'camera' || scannedCode) {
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
            setScannedCode(cleaned);
            toast.success(`Đã quét mã: ${cleaned}`);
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
  }, [activeMode, scannedCode, stopScanner]);

  const handleModeChange = (mode) => {
    setCameraError(null);
    if (mode !== 'camera') {
      stopScanner();
    }
    setActiveMode(mode);
  };

  const handleRestartScanner = () => {
    setCameraError(null);
    setScannedCode('');
    setCode('');
  };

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

      {activeMode === 'camera' && !scannedCode && (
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

      {scannedCode && (
        <div className="bg-surface border border-success/30 rounded-3xl p-6 shadow-xl mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-ink-muted font-bold">Mã QR vừa quét</p>
            <p className="text-xl font-mono font-bold text-success mt-1">{scannedCode}</p>
          </div>
          <button
            type="button"
            onClick={handleRestartScanner}
            className="px-4 py-2.5 rounded-xl bg-elevated hover:bg-elevated-hover border border-border-strong text-xs font-bold text-ink flex items-center gap-2 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Quét Mã Khác</span>
          </button>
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
