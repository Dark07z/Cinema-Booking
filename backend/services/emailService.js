const nodemailer = require("nodemailer");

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
    text: `Mã xác minh của bạn là ${otp}. Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.`,
    html: `<p>Mã xác minh đặt lại mật khẩu của bạn:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>`,
  });
};

exports.sendStaffActivationOtp = async (email, otp) => {
  const transporter = createTransporter();
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "");
  const activationUrl = `${frontendUrl}/activate-staff?email=${encodeURIComponent(email)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: "Kích hoạt tài khoản nhân viên NCC Cinema",
    text: `Mã kích hoạt tài khoản của bạn là ${otp}. Mã có hiệu lực trong 10 phút. Mở ${activationUrl} để thiết lập mật khẩu. Nếu bạn không mong đợi email này, hãy bỏ qua.`,
    html: `<p>Mã kích hoạt tài khoản nhân viên NCC Cinema:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>Mã có hiệu lực trong 10 phút.</p><p><a href="${activationUrl}">Mở trang kích hoạt tài khoản</a> để thiết lập mật khẩu.</p><p>Nếu bạn không mong đợi email này, hãy bỏ qua.</p>`,
  });
};
