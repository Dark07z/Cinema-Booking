
import { Tag, Award, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react';

export default function PricingPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
          <Tag className="w-8 h-8 text-rose-500" />
          <span>Bảng Giá Vé Chuẩn Quốc Gia</span>
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Áp dụng tại Trung tâm Chiếu phim Quốc gia (Số 87 Láng Hạ, Ba Đình, Hà Nội).
        </p>
      </div>

      {/* Main Table: Phim 2D */}
      <div className="bg-[#121826] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>Giá Vé Phim 2D Tiêu Chuẩn</span>
            </h3>
            <p className="text-xs text-slate-400">Áp dụng cho tất cả các phòng chiếu 2D</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-rose-600/20 text-rose-400 border border-rose-500/30">
            Đơn vị: VNĐ
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                <th className="py-3 px-4">Khung Giờ Chiếu</th>
                <th className="py-3 px-4">Thứ 2 - Thứ 5</th>
                <th className="py-3 px-4">Thứ 6, 7, Chủ Nhật & Ngày Lễ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white">Trước 12:00</td>
                <td className="py-3.5 px-4 text-emerald-400 font-bold">55.000 đ</td>
                <td className="py-3.5 px-4 text-amber-400 font-bold">75.000 đ</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white">Từ 12:00 - 17:00</td>
                <td className="py-3.5 px-4 text-emerald-400 font-bold">70.000 đ</td>
                <td className="py-3.5 px-4 text-amber-400 font-bold">90.000 đ</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white">Sau 17:00 (Giờ vàng)</td>
                <td className="py-3.5 px-4 text-emerald-400 font-bold">80.000 đ</td>
                <td className="py-3.5 px-4 text-rose-400 font-bold">100.000 đ</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Surcharge & Special Seats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#121826] border border-slate-800 rounded-3xl p-6 space-y-4">
          <h4 className="font-bold text-white text-base flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>Phụ Thu Ghế Đặc Biệt</span>
          </h4>
          <ul className="space-y-3 text-xs text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Ghế VIP (Hàng H, I):</strong> Hệ số nhân 1.5x (Vị trí trung tâm màn hình, góc nhìn âm thanh tối ưu).
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Ghế Đôi Couple (Hàng J):</strong> Hệ số nhân 2.0x (Dành cho 2 người, không gian riêng tư, nệm êm ái).
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Suất chiếu 3D:</strong> Phụ thu +20.000đ/vé (đã bao gồm kính 3D khử khuẩn).
              </div>
            </li>
          </ul>
        </div>

        <div className="bg-[#121826] border border-slate-800 rounded-3xl p-6 space-y-4">
          <h4 className="font-bold text-white text-base flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" />
            <span>Ưu Đãi Đặc Biệt Cho Khán Giả</span>
          </h4>
          <ul className="space-y-3 text-xs text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Học sinh - Sinh viên (U22):</strong> Đồng giá <strong>55.000đ/vé</strong> từ Thứ 2 đến Thứ 5 (xuất trình thẻ HSSV tại quầy).
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Thứ 3 Vui Vẻ (Happy Tuesday):</strong> Đồng giá vé tiêu chuẩn cho tất cả các suất chiếu trong ngày.
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Khán giả cao tuổi & Trẻ em dưới 0.9m:</strong> Miễn phí vé khi đi cùng người lớn (ngồi chung ghế).
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Rules Notice */}
      <div className="bg-[#101624] border border-slate-800/80 rounded-2xl p-5 flex items-start gap-3.5 text-xs text-slate-400 leading-relaxed">
        <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-slate-200 mb-1">Quy định xem phim tại rạp:</p>
          <p>
            Vui lòng mang theo CMND/CCCD hoặc giấy tờ tùy thân để kiểm tra đối với các phim phân loại <strong>T13, T16, T18</strong>.
            Vé đã thanh toán trực tuyến không hỗ trợ hoàn tiền hoặc đổi lịch chiếu trong vòng 60 phút trước giờ phim bắt đầu.
          </p>
        </div>
      </div>
    </div>
  );
}
