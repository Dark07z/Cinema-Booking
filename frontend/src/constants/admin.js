export const BOOKING_STATUS_META = {
  confirmed: {
    label: 'Đã thanh toán',
    badge: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
  },
  pending: {
    label: 'Đang giữ chỗ',
    badge: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
  },
  cancelled: {
    label: 'Đã hủy',
    badge: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
  },
  expired: {
    label: 'Hết hạn',
    badge: 'bg-slate-600/25 text-slate-300 border border-slate-600/40',
  },
  overbooked: {
    label: 'Trùng ghế',
    badge: 'bg-orange-500/20 text-orange-300 border border-orange-500/50',
  },
};

export const TX_STATUS_BADGE = {
  success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
  pending: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
  failed: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
  expired: 'bg-slate-600/25 text-slate-300 border border-slate-600/40',
  refunded: 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30',
};

export const VNPAY_CODE_DESC = {
  '00': 'Giao dịch thành công',
  '07': 'Trừ tiền thành công (giao dịch nghi ngờ)',
  '09': 'Thẻ/TK chưa đăng ký InternetBanking',
  '10': 'Xác thực sai quá 3 lần',
  '11': 'Hết hạn chờ thanh toán',
  '12': 'Thẻ/TK bị khóa',
  '13': 'Nhập sai OTP',
  '24': 'Khách hàng hủy giao dịch',
  '51': 'Tài khoản không đủ số dư',
  '65': 'Vượt hạn mức trong ngày',
  '75': 'Ngân hàng bảo trì',
  '79': 'Nhập sai mật khẩu quá số lần quy định',
  '97': 'Chữ ký không hợp lệ',
  '99': 'Lỗi hệ thống VNPay',
};

export const ALLOWED_NEXT_TX_STATUSES = {
  pending: [
    { value: 'success', label: 'Xác nhận thành công (Cấp vé)' },
    { value: 'failed', label: 'Đánh dấu thất bại (Hủy vé & nhả ghế)' },
    { value: 'expired', label: 'Đánh dấu hết hạn (Nhả ghế)' },
  ],
  success: [
    { value: 'refunded', label: 'Hoàn tiền (Hủy vé, nhả ghế, thu hồi điểm)' },
    { value: 'failed', label: 'Đánh dấu thất bại / Đối soát sai (Hủy vé)' },
  ],
  failed: [{ value: 'success', label: 'Khôi phục thành công (Cấp vé & tích điểm)' }],
  expired: [{ value: 'success', label: 'Khôi phục thành công (Cấp vé & tích điểm)' }],
  refunded: [],
};

export const STUDIO_STATUS_META = {
  active: {
    label: 'Hoạt động',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  maintenance: {
    label: 'Bảo trì',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  inactive: {
    label: 'Ngừng hoạt động',
    badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
};

export const SCREEN_TYPE_OPTIONS = [
  { value: '2D', label: '2D Kỹ thuật số' },
  { value: '3D', label: '3D RealD' },
  { value: 'IMAX', label: 'IMAX Laser' },
  { value: '4DX', label: '4DX Chuyển động' },
  { value: 'Dolby Atmos', label: 'Dolby Atmos' },
  { value: 'Gold Class', label: 'Gold Class VIP' },
];

export const USER_TIER_BADGES = {
  platinum: 'bg-cyan-950 text-cyan-300 border-cyan-500/40',
  gold: 'bg-amber-950 text-amber-300 border-amber-500/40',
  silver: 'bg-slate-800 text-slate-300 border-slate-500/40',
  member: 'bg-rose-950 text-rose-300 border-rose-500/40',
};

export const USER_ROLE_BADGES = {
  admin: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
  staff: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
  user: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
};

export function getRowRangeLabel(rowsCount = 10) {
  const safeRows = Math.min(26, Math.max(1, Number(rowsCount) || 10));
  return `A–${String.fromCharCode(64 + safeRows)}`;
}
