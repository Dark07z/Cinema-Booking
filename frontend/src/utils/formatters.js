export const formatCurrency = (amount = 0) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  })
    .format(amount)
    .replace('₫', 'đ');
};

export const formatDate = (dateString, options = {}) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const defaultOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...options,
  };

  return new Intl.DateTimeFormat('vi-VN', defaultOptions).format(date);
};

export const formatDateWithDay = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayName = days[date.getDay()];
  const formattedDate = formatDate(dateString);
  return `${dayName}, ${formattedDate}`;
};

export const formatDuration = (minutes) => {
  if (!minutes) return '';
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes} phút`;
  if (remainingMinutes === 0) return `${hours} giờ`;
  return `${hours} giờ ${remainingMinutes} phút`;
};

export const getAgeRatingColor = (ageRating) => {
  switch (ageRating) {
    case 'P':
      return {
        bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
        badge: 'bg-emerald-600 text-white',
        desc: 'Khán giả mọi lứa tuổi',
      };
    case 'T13':
      return {
        bg: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
        badge: 'bg-amber-600 text-white',
        desc: 'Phim cấm khán giả dưới 13 tuổi (13+)',
      };
    case 'T16':
      return {
        bg: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
        badge: 'bg-orange-600 text-white',
        desc: 'Phim cấm khán giả dưới 16 tuổi (16+)',
      };
    case 'T18':
      return {
        bg: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
        badge: 'bg-rose-600 text-white',
        desc: 'Phim cấm khán giả dưới 18 tuổi (18+)',
      };
    case 'C':
      return {
        bg: 'bg-slate-500/20 text-slate-400 border-slate-500/40',
        badge: 'bg-slate-600 text-white',
        desc: 'Phim không được phép phổ biến',
      };
    default:
      return {
        bg: 'bg-slate-500/20 text-slate-400 border-slate-500/40',
        badge: 'bg-slate-600 text-white',
        desc: 'Chưa phân loại',
      };
  }
};
