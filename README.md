# Hệ thống Đặt vé và Quản lý Rạp chiếu phim trực tuyến (PTIT Cinema)

**Môn học:** `Lập trình Web (RIPT1306-20261-04)`

**Nền tảng:** Web Application (Full-stack SPA + RESTful API + Real-time Socket.io)

## Giới thiệu dự án

Dự án **PTIT Cinema** là hệ thống đặt vé xem phim trực tuyến và quản lý vận hành cụm rạp chiếu phim toàn diện, mang lại trải nghiệm đặt vé nhanh chóng, trực quan cho khán giả đồng thời cung cấp công cụ kiểm soát vé tại quầy cho nhân viên (**Staff**) và bảng điều khiển quản trị (**Admin**) chuyên sâu.

Hệ thống giải quyết triệt để các bài toán thực tế trong quy trình bán vé rạp chiếu phim như:
- **Chống đặt trùng ghế đồng thời (Race Condition):** Sử dụng cập nhật nguyên tử (Atomic MongoDB `findOneAndUpdate`) kết hợp **Socket.io Real-time** để đồng bộ trạng thái ghế ngay lập tức tới tất cả người dùng đang xem cùng suất chiếu.
- **Tự động giữ chỗ & giải phóng ghế quá hạn:** Mỗi đơn đặt vé được tạm giữ ghế trong **7 phút** (`SEAT_HOLD_MINUTES`) kèm bộ đếm ngược thời gian thực; tác vụ **Cron Job** tự động quét và giải phóng ghế hết hạn mỗi phút.
- **Thanh toán & Đối soát tự động:** Tích hợp cổng thanh toán **VNPay Sandbox** (xác thực chữ ký `HMAC-SHA512`, xử lý IPN/Return URL và truy vấn đối soát `QueryDR`), tự động gửi **vé điện tử kèm mã QR** qua email khi thanh toán thành công.
- **Vận hành đa vai trò:** Phân quyền rõ ràng cho **Khách hàng (User)**, **Nhân viên soát vé (Staff)** và **Quản trị viên (Admin)**.

---

## Tài khoản trải nghiệm

| Vai trò | Email | Mật khẩu | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@test.com` | `admin123` | Quản trị toàn hệ thống (`/admin/dashboard`) |
| **Staff** | `d@d.com` | `123456` | Soát vé QR tại cửa rạp (`/staff/check-in`) |
| **User** | `cccc@d.com` | `123456` | Đặt vé, tích điểm & quản lý vé cá nhân |

---

## Công nghệ sử dụng

### Frontend (`/frontend`)
* **Ngôn ngữ:** JavaScript (ES Modules), HTML5, CSS3
* **Framework / Build Tool:** React 19 (`react`), Vite 8 (`vite`)
* **UI/UX:** Tailwind CSS v4 (`@tailwindcss/vite`), Lucide Icons (`lucide-react`), React Hot Toast (`react-hot-toast`)
* **Routing & Quản lý State:** React Router v7 (`react-router-dom`), Zustand (`zustand`), TanStack React Query (`@tanstack/react-query`)
* **Công cụ khác:** Axios (Silent Refresh Token Interceptor), Socket.io Client (`socket.io-client`), Recharts (`recharts`), QR Code (`qrcode.react`, `html5-qrcode`)

### Backend (`/backend`)
* **Ngôn ngữ & Môi trường:** JavaScript (CommonJS), Node.js
* **Framework:** Express 5 (`express`)
* **Database & ODM:** MongoDB, Mongoose (`mongoose`)
* **Xác thực & Bảo mật:** JWT (`jsonwebtoken` — Access Token & Refresh Token), `bcryptjs`, `cookie-parser`, `express-rate-limit`, `cors`
* **Thanh toán & Real-time:** VNPay Sandbox (`crypto` HMAC-SHA512, `qs`, `axios`), Socket.io Server (`socket.io`)
* **Công cụ khác:** `node-cron` (Dọn booking hết hạn mỗi phút), `nodemailer` (Gửi email OTP & vé QR), `qrcode`, `uuid`

---

## Các tính năng chính

### Dành cho Khách hàng (User)
1. **Xác thực & Tài khoản:** Đăng ký, đăng nhập (JWT + tự động làm mới token), quên mật khẩu qua OTP email (hiệu lực 5 phút), cập nhật thông tin cá nhân và đổi mật khẩu.
2. **Khám phá Phim & Lịch chiếu:** Trang chủ với Banner Slider phim nổi bật, danh sách *Phim đang chiếu* / *Phim sắp chiếu*, xem trailer, lọc lịch chiếu theo cụm rạp/ngày/định dạng (`2D`, `3D`, `IMAX`, `4DX`) và xem bảng giá vé (`/pricing`).
3. **Chọn ghế & Giữ chỗ Real-time:** Ma trận sơ đồ ghế trực quan gồm Ghế Thường (`1.0x`), Ghế VIP (`1.5x` - hàng H, I) và Ghế Đôi Couple (`2.0x` - hàng J); tối đa 8 ghế/đơn; tự động giữ ghế trong 7 phút và đồng bộ tức thì qua Socket.io.
4. **Combo Bắp nước, Voucher & Điểm thưởng:** Thêm combo F&B kèm vé, áp dụng mã giảm giá (`NCCVIP`, `CHAOBANMOI`, `NCCLOVE`) hoặc đổi điểm hội viên (`1 điểm = 1.000đ`, tối đa 50% giá trị đơn).
5. **Thanh toán VNPay & Vé điện tử QR:** Thanh toán an toàn qua cổng VNPay Sandbox (hoặc xác nhận trực tiếp với đơn `0đ` sau ưu đãi), nhận email vé điện tử đính kèm mã QR, theo dõi lịch sử hoặc hủy đơn chờ thanh toán tại `/my-bookings`.
6. **Hội viên & Tích điểm:** Tự động tích lũy chi tiêu và điểm thưởng (`10.000đ = 1 điểm`), nâng hạng thẻ qua 4 cấp độ: **Member**, **Silver** (từ 2.000.000đ), **Gold** (từ 5.000.000đ) và **Platinum** (từ 10.000.000đ).

### Dành cho Nhân viên (Staff)
1. **Kích hoạt tài khoản Staff:** Nhận mã OTP 6 số qua email do Admin cấp và thiết lập mật khẩu lần đầu tại `/activate-staff`.
2. **Soát vé QR & Check-in (`/staff/check-in`):** Quét mã QR trực tiếp bằng camera (`html5-qrcode`) hoặc nhập mã đặt vé thủ công; hỗ trợ chế độ tự động check-in, cảnh báo vé không hợp lệ, chưa thanh toán hoặc đã check-in trước đó.

### Dành cho Quản trị viên (Admin)
1. **Dashboard thống kê (`/admin/dashboard`):** Theo dõi KPI doanh thu, sản lượng vé, tỷ lệ lấp đầy, lọc theo cụm rạp và khoảng thời gian (Hôm nay / 7 ngày / 30 ngày / Tháng này / Tùy chọn), biểu đồ xu hướng Recharts và Top phim/cụm rạp nổi bật.
2. **Quản lý Phim (`/admin/movies`):** Thêm, sửa, xóa phim, phân loại độ tuổi (`P`, `T13`, `T16`, `T18`, `C`), trạng thái chiếu và **Import nhanh hàng loạt từ JSON** (tối đa 50 phim/lần).
3. **Quản lý Rạp, Phòng chiếu & Sơ đồ ghế (`/admin/cinemas`):** Quản lý Tỉnh/Thành phố, Cụm rạp, Phòng chiếu (`2D`, `3D`, `IMAX`, `4DX`, `Dolby Atmos`, `Gold Class`) và sinh tự động sơ đồ ghế (`A1`–`J10`).
4. **Quản lý Lịch chiếu (`/admin/showtimes`):** Trực quan hóa theo *Room Schedule Board* hoặc dạng bảng, tạo hàng loạt suất chiếu theo nhiều khung giờ, sao chép lịch sang ngày khác và tự động phát hiện xung đột lịch (kèm 15 phút dọn phòng).
5. **Quản lý Đơn đặt vé & Giao dịch (`/admin/bookings`, `/admin/transactions`):** Tra cứu, lọc đơn/giao dịch, hủy đơn (giải phóng ghế và hoàn điểm), đối soát giao dịch trực tiếp với VNPay (`QueryDR`) và cập nhật trạng thái hoàn tiền.
6. **Quản lý Người dùng & Nhân viên (`/admin/users`):** Tìm kiếm, lọc theo hạng thành viên, điều chỉnh điểm/hạng thẻ, khóa/mở khóa tài khoản, tạo tài khoản Staff và gửi lại OTP kích hoạt.

---

## Sơ đồ luồng hoạt động

```mermaid
flowchart TD
    A["Khách hàng chọn Phim & Suất chiếu"] --> B["Chọn ghế trên sơ đồ Real-time (Tối đa 8 ghế)"]
    B --> C{"Giữ ghế thành công? (Atomic Lock + Socket.io)"}
    C -- "Trùng ghế" --> B
    C -- "Thành công (Giữ 7 phút)" --> D["Chọn Combo F&B, Voucher & Điểm thưởng"]
    D --> E{"Thanh toán trong thời gian giữ ghế?"}
    E -- "Hết hạn (Cron Job / Hủy)" --> F["Giải phóng ghế & cập nhật Expired/Cancelled"]
    F --> G["Socket.io phát SEATS_RELEASED tới các client"]
    E -- "Thanh toán VNPay / 0đ" --> H["Xác thực chữ ký HMAC-SHA512 & IPN"]
    H -- "Thành công" --> I["Xác nhận Booking + Cộng điểm/hạng + Gửi Email Vé QR"]
    I --> J["Staff quét QR / nhập mã Check-in tại cửa rạp"]
```

---

## ⚙️ Hướng dẫn Cài đặt & Chạy dự án (Local Setup)

### Yêu cầu hệ thống
* **Node.js** (Khuyến nghị v20.x LTS trở lên)
* **MongoDB** (Local hoặc MongoDB Atlas)
* **Git**
* Tài khoản **VNPay Sandbox** (nếu kiểm thử cổng thanh toán) và **Gmail App Password** (nếu kiểm thử gửi OTP & vé điện tử qua email)

### Bước 1: Clone dự án
```bash
git clone https://github.com/Dark07z/Cinema-Booking.git
cd Cinema-Booking
```

### Bước 2: Thiết lập Backend
1. Di chuyển vào thư mục `backend`:
   ```bash
   cd backend
   ```
2. Cài đặt các gói thư viện:
   ```bash
   npm install
   ```
3. Cấu hình biến môi trường:
   * Tạo file `.env` từ file mẫu `.env.example`:
     ```bash
     cp .env.example .env
     ```
     *(Trên Windows PowerShell có thể dùng `Copy-Item .env.example .env`)*
   * Cập nhật các biến quan trọng trong `.env`:
     ```env
     PORT=5000
     NODE_ENV=development

     MONGODB_URI=mongodb://localhost:27017/ptit_cinema

     JWT_SECRET=
     JWT_REFRESH_SECRET=
     JWT_EXPIRE=1d
     JWT_REFRESH_EXPIRE=7d

     CORS_ORIGIN=http://localhost:3000
     FRONTEND_URL=http://localhost:3000

     # VNPay Sandbox
     VNP_TMN_CODE=
     VNP_HASH_SECRET=
     VNP_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
     VNP_RETURN_URL=http://localhost:3000/payment/result
     VNP_API_URL=https://sandbox.vnpayment.vn/merchant_webapi/api/transaction

     # Booking
     SEAT_HOLD_MINUTES=7

     # Email (Gmail App Password)
     EMAIL_SERVICE=gmail
     EMAIL_USER=
     EMAIL_APP_PASSWORD=
     EMAIL_FROM=
     RESET_OTP_SECRET=
     ```
4. Khởi động server Backend:
   ```bash
   npm run dev
   ```
   *Backend sẽ chạy tại: `http://localhost:5000` (Health check: `http://localhost:5000/api/health`)*

### Bước 3: Thiết lập Frontend
1. Mở một terminal mới, di chuyển vào thư mục `frontend`:
   ```bash
   cd frontend
   ```
2. Cài đặt các gói thư viện:
   ```bash
   npm install
   ```
3. *(Tùy chọn)* Khi chạy ở môi trường dev local, Vite đã cấu hình sẵn proxy `/api` trỏ tới `http://localhost:5000` và Socket.io kết nối tới `http://localhost:5000`. Nếu triển khai tách domain, tạo file `.env` với:
   ```env
   VITE_API_URL=http://localhost:5000/api
   VITE_SOCKET_URL=http://localhost:5000
   ```
4. Khởi động ứng dụng Frontend:
   ```bash
   npm run dev
   ```
   *Frontend sẽ chạy tại: `http://localhost:3000`*

---

## Hướng dẫn sử dụng hệ thống (User Guide)

### Phần 1: Dành cho Khách hàng (User)

**1. Đăng ký, Đăng nhập & Khôi phục mật khẩu**
* Truy cập trang chủ, chọn **Đăng nhập / Đăng ký**.
* Nếu chưa có tài khoản, đăng ký tại `/register` với Họ tên, Email, SĐT và Mật khẩu (tối thiểu 6 ký tự).
* Trường hợp quên mật khẩu, vào `/forgot-password` để nhận mã OTP 6 số qua email và đặt lại mật khẩu mới.

**2. Tìm kiếm Phim & Lịch chiếu**
* Vào mục **Phim** (`/movies`) để xem danh sách *Đang chiếu* / *Sắp chiếu*, xem trailer và chi tiết phim.
* Vào mục **Lịch chiếu** (`/showtimes`) để lọc theo cụm rạp, ngày chiếu và định dạng phòng chiếu (`2D`, `3D`, `IMAX`, `4DX`), sau đó nhấn vào khung giờ chiếu muốn đặt.

**3. Chọn ghế, Combo Bắp nước & Thanh toán**
* Trên sơ đồ phòng chiếu, chọn tối đa 8 ghế còn trống (các ghế đang có người khác giữ sẽ được khóa đồng bộ real-time qua Socket.io).
* Nhấn tiếp tục để hệ thống tạo đơn giữ ghế trong **7 phút**, sau đó chọn thêm Combo bắp nước nếu cần.
* Ở bước thanh toán: nhập mã giảm giá (nếu có) hoặc tick chọn đổi điểm thưởng hội viên, rồi nhấn **Thanh Toán Ngay Qua VNPay**.
* Sau khi thanh toán thành công tại `/payment/result`, vé điện tử kèm mã QR sẽ hiển thị ngay trên màn hình và được gửi về email đăng ký.

**4. Quản lý Vé & Thẻ Hội viên**
* Truy cập **Vé của tôi** (`/my-bookings`) để xem mã QR check-in, lọc theo trạng thái vé (`Đã thanh toán`, `Chờ thanh toán`, `Đã hủy`, `Hết hạn`) hoặc hủy đơn đang chờ thanh toán.
* Truy cập **Hồ sơ cá nhân** (`/profile?tab=membership`) để theo dõi điểm thưởng hiện có và tiến trình nâng hạng thẻ thành viên.

---

### Phần 2: Dành cho Nhân viên soát vé (Staff)
*(Lưu ý: Đăng nhập bằng tài khoản có Role là `staff`)*

**1. Kích hoạt tài khoản lần đầu**
* Mở liên kết kích hoạt từ email do Admin gửi (hoặc truy cập `/activate-staff`), nhập mã OTP 6 số và thiết lập mật khẩu đăng nhập.

**2. Soát vé tại cửa rạp (`/staff/check-in`)**
* Chọn chế độ **Quét Camera QR** để đưa mã QR trên vé điện tử của khách vào khung quét, hoặc chuyển sang chế độ **Nhập mã thủ công** để tra cứu theo mã đặt vé.
* Kiểm tra thông tin phim, suất chiếu, số ghế và nhấn **Xác nhận Check-in** (hoặc bật chế độ *Auto Check-in* để xác nhận ngay với vé hợp lệ). Hệ thống sẽ cảnh báo nếu vé chưa thanh toán hoặc đã được check-in trước đó.

---

### Phần 3: Dành cho Ban Quản trị (Admin)
*(Lưu ý: Đăng nhập bằng tài khoản có Role là `admin`)*

**1. Xem Tổng quan Doanh thu (`/admin/dashboard`)**
* Theo dõi doanh thu, số vé bán ra, tỷ lệ lấp đầy và biểu đồ xu hướng theo bộ lọc thời gian (*Hôm nay*, *7 ngày qua*, *30 ngày qua*, *Tháng này*, *Tùy chọn*) và theo từng cụm rạp.

**2. Quản lý Phim (`/admin/movies`)**
* Thêm mới, chỉnh sửa thông tin, cập nhật trạng thái (`coming_soon`, `now_showing`, `ended`) hoặc sử dụng tính năng **Import nhanh từ JSON** để thêm nhiều phim cùng lúc.

**3. Quản lý Cụm rạp, Phòng chiếu & Ghế (`/admin/cinemas`)**
* Quản lý danh sách Tỉnh/Thành phố, Cụm rạp và Phòng chiếu (`2D`, `3D`, `IMAX`, `4DX`, `Dolby Atmos`, `Gold Class`).
* Trong chi tiết phòng chiếu, sử dụng chức năng **Sinh ghế tự động** để tạo nhanh ma trận ghế `A1`–`J10` (phân loại sẵn Thường, VIP, Couple).

**4. Quản lý Lịch chiếu (`/admin/showtimes`)**
* Chuyển đổi linh hoạt giữa *Room Schedule Board* và chế độ bảng để kiểm soát lịch từng phòng.
* Hỗ trợ **Tạo nhiều suất chiếu cùng lúc** và **Sao chép lịch chiếu theo ngày**, hệ thống tự động kiểm tra trùng giờ chiếu (bao gồm 15 phút dọn phòng).

**5. Quản lý Đơn đặt vé, Giao dịch & Người dùng**
* **Đơn đặt vé (`/admin/bookings`):** Lọc theo trạng thái, ngày đặt, check-in; xem chi tiết hoặc hủy đơn khi cần.
* **Giao dịch (`/admin/transactions`):** Tra cứu giao dịch VNPay, chạy **QueryDR** đối soát trực tiếp với cổng VNPay hoặc cập nhật trạng thái hoàn tiền.
* **Người dùng & Staff (`/admin/users`):** Tìm kiếm khách hàng, điều chỉnh điểm/hạng thành viên, khóa/mở khóa tài khoản, tạo mới tài khoản nhân viên và gửi lại OTP kích hoạt.

---

##Tác giả (Thành viên nhóm)

1. **Nguyễn Đình Lâm Đức (Trưởng nhóm)** - `B25DCCC301`
2. **Nguyễn Danh Toàn** - `B25DCCC225`
3. **Trần Xuân Bách** - `B25DCCC031`

*Cảm ơn bạn đã quan tâm đến dự án PTIT Cinema!*
