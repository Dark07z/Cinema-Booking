import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'max-w-2xl',
  variant = 'default',
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div
        className={`relative w-full ${maxWidth} border shadow-2xl overflow-hidden z-10 ${
          variant === 'admin'
            ? 'bg-admin-surface border-admin-border rounded-lg'
            : 'bg-[#131926] border-slate-800 rounded-2xl shadow-rose-950/20'
        }`}
      >
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            variant === 'admin'
              ? 'border-admin-border bg-admin-sidebar'
              : 'border-slate-800/80 bg-[#161d2d]'
          }`}
        >
          <h3 className={`font-semibold ${variant === 'admin' ? 'text-sm text-admin-ink' : 'text-lg text-slate-100'}`}>
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className={`p-1 transition-colors ${
              variant === 'admin'
                ? 'rounded-md text-admin-ink-muted hover:text-admin-ink hover:bg-admin-elevated'
                : 'rounded-lg text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
