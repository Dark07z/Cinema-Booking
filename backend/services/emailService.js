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

    const qrDataUrl = await generateQRCodeDataUrl(booking.bookingCode);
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
    const concessionsStr =
      booking.concessions?.length > 0
        ? booking.concessions.map((c) => `${c.name} (x${c.quantity})`).join(", ")
        : "";
    const formatVND = (num) =>
      new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(num || 0);

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER || '"PTIT Cinema" <no-reply@ptitcinema.vn>',
      to: recipientEmail,
      subject: `Vé xem phim: ${movie.title || "PTIT Cinema"} - Mã vé: ${booking.bookingCode}`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0b0f19; color: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #1e293b;">
          <div style="padding: 8px 0 16px 0; text-align: center; border-bottom: 1px solid #1e293b;">
            <span style="display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; background: rgba(16,185,129,0.18); color: #34d399; border: 1px solid rgba(16,185,129,0.4);">
              ĐÃ THANH TOÁN (HỢP LỆ)
            </span>
            <h1 style="margin: 12px 0 4px 0; color: #f8fafc; font-size: 20px; font-weight: 800;">${movie.title || "Phim chiếu rạp"}</h1>
            <p style="margin: 0; color: #94a3b8; font-size: 13px;">Cảm ơn bạn đã đặt vé. Vui lòng xuất trình mã QR bên dưới tại quầy hoặc cửa soát vé.</p>
          </div>

          <div style="background: #121826; padding: 20px; border: 1px solid #1e293b; margin: 18px 0; border-radius: 14px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr>
                <td style="padding: 6px 0; color: #94a3b8;">Ngày chiếu:</td>
                <td style="padding: 6px 0; color: #f8fafc; font-weight: 600; text-align: right;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #94a3b8;">Suất chiếu:</td>
                <td style="padding: 6px 0; color: #fb7185; font-weight: 700; text-align: right;">${showtime.startTime} (${showtime.format || "2D"})</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #94a3b8;">Rạp chiếu:</td>
                <td style="padding: 6px 0; color: #f8fafc; font-weight: 600; text-align: right;">${cinema.name || "PTIT Cinema"}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #94a3b8;">Phòng chiếu:</td>
                <td style="padding: 6px 0; color: #f8fafc; font-weight: 600; text-align: right;">${studio.name || "Phòng 1"}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #94a3b8;">Ghế ngồi:</td>
                <td style="padding: 6px 0; color: #fb7185; font-weight: 800; font-size: 15px; text-align: right;">${seatCodesStr}</td>
              </tr>
              ${
                concessionsStr
                  ? `<tr>
                <td style="padding: 6px 0; color: #94a3b8;">Bắp nước kèm theo:</td>
                <td style="padding: 6px 0; color: #fda4af; font-weight: 600; text-align: right;">${concessionsStr}</td>
              </tr>`
                  : ""
              }
              <tr>
                <td style="padding: 12px 0 0 0; border-top: 1px solid #1e293b; color: #94a3b8;">Tổng tiền:</td>
                <td style="padding: 12px 0 0 0; border-top: 1px solid #1e293b; color: #f8fafc; font-weight: 800; font-size: 16px; text-align: right;">${formatVND(transaction?.amount ?? booking.totalPrice)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0 0 0; color: #94a3b8;">Mã đặt vé:</td>
                <td style="padding: 6px 0 0 0; color: #fb7185; font-family: monospace; font-weight: 800; font-size: 16px; text-align: right;">${booking.bookingCode}</td>
              </tr>
            </table>
          </div>

          <div style="text-align: center; background: #101624; border: 1px solid #1e293b; padding: 18px; border-radius: 14px;">
            ${
              qrBase64Data
                ? `<div style="display: inline-block; background: #ffffff; padding: 10px; border-radius: 12px;"><img src="cid:ticket-qr-code" style="width: 170px; height: 170px; display: block;" alt="QR Code" /></div>`
                : `<p style="color: #f8fafc; font-family: monospace; font-weight: 700;">${booking.bookingCode}</p>`
            }
            <p style="color: #cbd5e1; font-family: monospace; font-size: 12px; font-weight: 700; margin: 10px 0 4px 0;">${booking.bookingCode}</p>
            <p style="color: #94a3b8; font-size: 12px; margin: 0;">Xuất trình mã này tại quầy hoặc cửa soát vé</p>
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

