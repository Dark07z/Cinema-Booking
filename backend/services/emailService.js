const nodemailer = require("nodemailer");
const qrcode = require("qrcode");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");

const createTransporter = () => {
  const user = process.env.EMAIL_USER;
  const appPassword = process.env.EMAIL_APP_PASSWORD;

  if (!user || !appPassword) {
    throw new Error("EMAIL_USER và EMAIL_APP_PASSWORD chưa được cấu hình");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass: appPassword.replace(/\s/g, ""),
    },
  });
};

exports.sendPasswordResetOtp = async (email, otp) => {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: "Mã xác minh đặt lại mật khẩu",
    text: `Mã xác minh của bạn là ${otp}. Mã có hiệu lực trong 5 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.`,
    html: `<p>Mã xác minh đặt lại mật khẩu của bạn:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>Mã có hiệu lực trong 5 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>`,
  });
};

exports.sendStaffActivationOtp = async (email, otp) => {
  const transporter = createTransporter();
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "");
  const activationUrl = `${frontendUrl}/activate-staff?email=${encodeURIComponent(email)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: "Kích hoạt tài khoản nhân viên PTIT Cinema",
    text: `Mã kích hoạt tài khoản của bạn là ${otp}. Mã có hiệu lực trong 10 phút. Mở ${activationUrl} để thiết lập mật khẩu. Nếu bạn không mong đợi email này, hãy bỏ qua.`,
    html: `<p>Mã kích hoạt tài khoản nhân viên PTIT Cinema:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>Mã có hiệu lực trong 10 phút.</p><p><a href="${activationUrl}">Mở trang kích hoạt tài khoản</a> để thiết lập mật khẩu.</p><p>Nếu bạn không mong đợi email này, hãy bỏ qua.</p>`,
  });
};

async function generateQRCodeDataUrl(payload) {
  try {
    const dataString = typeof payload === "string" ? payload : JSON.stringify(payload);
    return await qrcode.toDataURL(dataString, {
      errorCorrectionLevel: "M",
      type: "image/png",
      margin: 2,
      width: 250,
      color: { dark: "#0b0f19", light: "#ffffff" },
    });
  } catch (err) {
    console.error("[EmailService] Lỗi sinh mã QR code:", err.message);
    return null;
  }
}

exports.sendTicketConfirmationEmail = async (bookingId) => {
  try {
    const booking = await Booking.findById(bookingId)
      .populate("userId", "name email phone")
      .populate({
        path: "showtimeId",
        populate: [
          { path: "movieId", select: "title poster duration ageRating" },
          { path: "studioId", select: "name screenType studioCode" },
          { path: "bioskopId", select: "name address" },
        ],
      });

    if (!booking) {
      console.warn(`[EmailService] Không tìm thấy booking ID: ${bookingId}`);
      return { success: false, message: "Booking không tồn tại" };
    }

    const user = booking.userId;
    const recipientEmail = user?.email;
    if (!recipientEmail) {
      return { success: false, message: "Người dùng không có email" };
    }

    const showtime = booking.showtimeId || {};
    const movie = showtime.movieId || {};
    const studio = showtime.studioId || {};
    const cinema = showtime.bioskopId || {};

    const transaction = await Transaction.findOne({
      bookingId: booking._id,
      status: "success",
    });

    const qrPayload = {
      bookingCode: booking.bookingCode,
      bookingId: booking._id.toString(),
      movie: movie.title || "Cinema Movie",
      cinema: cinema.name || "Cinema",
      studio: studio.name || "Studio",
      seats: booking.seats.map((s) => s.code),
      showDate: showtime.date,
      startTime: showtime.startTime,
    };

    const qrDataUrl = await generateQRCodeDataUrl(qrPayload);
    const qrBase64Data = qrDataUrl ? qrDataUrl.split(",")[1] : null;

    const formattedDate = showtime.date
      ? new Date(showtime.date).toLocaleDateString("vi-VN", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "Đang cập nhật";

    const seatCodesStr = booking.seats.map((s) => s.code).join(", ");
    const formatVND = (num) =>
      new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(num || 0);

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER || '"Cinemaa" <no-reply@cinemaa.vn>',
      to: recipientEmail,
      subject: `Vé xem phim: ${movie.title || "Cinemaa"} - Mã vé: ${booking.bookingCode}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0b0f19; color: #f8fafc; padding: 20px; border-radius: 16px; border: 1px solid #1e293b;">
          <div style="padding: 20px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="margin: 0; color: #fff; font-size: 22px;">CINEMAA — VÉ ĐIỆN TỬ</h1>
            <p style="margin: 4px 0 0 0; color: #ffe4e6; font-size: 13px;">Đặt vé thành công!</p>
          </div>
          <div style="background: #131b2e; padding: 20px; border: 1px dashed #334155; margin: 16px 0; border-radius: 12px;">
            <h3 style="color: #f43f5e; margin: 0 0 10px 0;">${movie.title || "Phim chiếu rạp"}</h3>
            <p style="margin: 4px 0; font-size: 14px; color: #cbd5e1;">Mã vé: <strong style="color: #fff;">${booking.bookingCode}</strong></p>
            <p style="margin: 4px 0; font-size: 14px; color: #cbd5e1;">Rạp: <strong style="color: #fff;">${cinema.name || "Cinema"}</strong></p>
            <p style="margin: 4px 0; font-size: 14px; color: #cbd5e1;">Phòng: <strong style="color: #fff;">${studio.name || "Studio"}</strong></p>
            <p style="margin: 4px 0; font-size: 14px; color: #cbd5e1;">Suất chiếu: <strong style="color: #fff;">${showtime.startTime} - ${formattedDate}</strong></p>
            <p style="margin: 4px 0; font-size: 14px; color: #cbd5e1;">Ghế: <strong style="color: #fbbf24;">${seatCodesStr}</strong></p>
            <p style="margin: 4px 0; font-size: 14px; color: #cbd5e1;">Tổng tiền: <strong style="color: #10b981;">${formatVND(transaction?.amount || booking.totalPrice)}</strong></p>
          </div>
          <div style="text-align: center; background: #ffffff; padding: 16px; border-radius: 12px; margin: 16px 0;">
            ${qrBase64Data ? `<img src="cid:ticket-qr-code" style="width: 200px; height: 200px;" alt="QR Code" />` : `<p style="color: #000;">${booking.bookingCode}</p>`}
            <p style="color: #475569; font-size: 12px; margin: 8px 0 0 0;">Xuất trình mã QR tại rạp để soát vé vào phòng chiếu</p>
          </div>
        </div>
      `,
      attachments: qrBase64Data
        ? [
            {
              filename: `ticket-${booking.bookingCode}.png`,
              content: qrBase64Data,
              encoding: "base64",
              cid: "ticket-qr-code",
            },
          ]
        : [],
    };

    const transporter = createTransporter();
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error("[EmailService] Lỗi gửi email vé:", error.message);
    return { success: false, error: error.message };
  }
};

