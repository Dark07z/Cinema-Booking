import Modal from '../../common/Modal';

export default function AdminCancelBookingModal({
  booking,
  reason,
  onReasonChange,
  submitting,
  onClose,
  onSubmit,
}) {
  const isPaidOrder = booking?.status === 'confirmed' || booking?.status === 'overbooked';

  return (
    <Modal
      isOpen={!!booking}
      onClose={() => !submitting && onClose()}
      title={
        booking?.status === 'pending'
          ? `Hủy giữ chỗ — ${booking?.bookingCode}`
          : `Hủy vé & hoàn tiền — ${booking?.bookingCode}`
      }
      maxWidth="max-w-lg"
    >
      {booking && (
        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-lg bg-amber-950/30 border border-amber-500/40 text-amber-200 space-y-1">
            {isPaidOrder ? (
              <>
                <p className="font-semibold">Thao tác sẽ cập nhật đồng bộ:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>Chuyển trạng thái đơn sang Đã hủy.</li>
                  {booking.status === 'confirmed' && (
                    <li>
                      Giải phóng ghế{' '}
                      <strong>{booking.seats?.map((s) => s.code).join(', ')}</strong>.
                    </li>
                  )}
                  <li>Đánh dấu giao dịch thanh toán sang Hoàn tiền (Refunded).</li>
                  <li>Hoàn tác điểm tích lũy và điểm đã sử dụng.</li>
                </ul>
              </>
            ) : (
              <p>Đơn giữ chỗ sẽ bị hủy, ghế được nhả ngay lập tức và đóng giao dịch chờ.</p>
            )}
          </div>

          <div>
            <label className="block text-admin-ink-soft font-medium mb-1.5">
              Lý do hủy / ghi chú đối soát
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              required
              placeholder="Nhập lý do hủy vé..."
              className="w-full px-3 py-2 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink focus:outline-none focus:border-admin-accent"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-admin-ink-soft font-medium transition-colors"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-admin-accent hover:bg-admin-accent-hover disabled:opacity-50 text-white font-semibold transition-colors"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận hủy'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
