import { Phone, Mail, MapPin, Clock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="w-full bg-[#0C0F14] border-t border-slate-800/80 text-slate-400 text-sm mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/Logo_PTIT_University.png"
                alt="PTIT Cinema"
                className="h-9 w-auto object-contain"
              />
              <div>
                <div className="font-extrabold text-base tracking-tight flex items-center gap-1">
                  <span className="text-[#E01B22]">PTIT</span>
                  <span className="text-white">CINEMA</span>
                </div>
                <p className="text-[11px] text-slate-400">Trung tâm Chiếu phim PTIT</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Hệ thống đặt vé rạp chiếu phim trực tuyến hiện đại, mượt mà với tính năng giữ ghế thời gian thực và thanh toán VNPay.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider">
              Khám Phá
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/movies" className="hover:text-rose-400 transition-colors">
                  Phim đang chiếu
                </Link>
              </li>
              <li>
                <Link to="/movies" className="hover:text-rose-400 transition-colors">
                  Phim sắp chiếu
                </Link>
              </li>
              <li>
                <Link to="/showtimes" className="hover:text-rose-400 transition-colors">
                  Lịch chiếu phim
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-rose-400 transition-colors">
                  Bảng giá vé tiêu chuẩn
                </Link>
              </li>
              <li>
                <Link to="/profile?tab=membership" className="hover:text-rose-400 transition-colors">
                  Chính sách hội viên & Tích điểm
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider">
              Quy Định & Hướng Dẫn
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <span className="hover:text-rose-400 cursor-pointer">
                  Điều khoản sử dụng dịch vụ
                </span>
              </li>
              <li>
                <span className="hover:text-rose-400 cursor-pointer">
                  Chính sách bảo mật thông tin
                </span>
              </li>
              <li>
                <span className="hover:text-rose-400 cursor-pointer">
                  Quy định phân loại độ tuổi khán giả
                </span>
              </li>
              <li>
                <span className="hover:text-rose-400 cursor-pointer">
                  Chính sách đổi trả & Hoàn vé
                </span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider">
              Liên Hệ & Trợ Giúp
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>Km10, Đường Nguyễn Trãi, Q. Hà Đông, Hà Nội</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Hotline hỗ trợ: 024.3351.2252</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-rose-500 shrink-0" />
                <span>support@ptitcinema.vn</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Giờ làm việc: 08:00 - 23:30 (Cả ngày lễ)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© 2026 PTIT Cinema.</p>
        </div>
      </div>
    </footer>
  );
}
