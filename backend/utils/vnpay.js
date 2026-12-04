const crypto = require("crypto");
const qs = require("qs");
const axios = require("axios");

const VNPAY_RESPONSE_MESSAGES = {
  "00": "Giao dịch thành công",
  "07": "Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường).",
  "09": "Giao dịch không thành công do: Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng.",
  "10": "Giao dịch không thành công do: Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.",
  "11": "Giao dịch không thành công do: Đã hết hạn chờ thanh toán. Vui lòng thực hiện lại giao dịch.",
  "12": "Giao dịch không thành công do: Thẻ/Tài khoản của khách hàng bị khóa.",
  "13": "Giao dịch không thành công do: Quý khách nhập sai mật khẩu xác thực giao dịch (OTP).",
  "24": "Giao dịch không thành công do: Khách hàng hủy giao dịch.",
  "51": "Giao dịch không thành công do: Tài khoản của quý khách không đủ số dư để thực hiện giao dịch.",
  "65": "Giao dịch không thành công do: Tài khoản đã vượt quá hạn mức giao dịch trong ngày.",
  "75": "Ngân hàng thanh toán đang bảo trì.",
  "79": "Giao dịch không thành công do: Nhập sai mật khẩu thanh toán quá số lần quy định.",
  "97": "Chữ ký bảo mật (SecureHash) không hợp lệ.",
  "99": "Lỗi hệ thống hoặc lỗi không xác định từ cổng thanh toán.",
};

function getVnpayResponseMessage(code) {
  if (!code) return "Không xác định mã phản hồi VNPay";
  return VNPAY_RESPONSE_MESSAGES[String(code)] || `Giao dịch không thành công (Mã lỗi VNPay: ${code})`;
}

function formatDate(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  return get("year") + get("month") + get("day") + get("hour") + get("minute") + get("second");
}

function sortObject(obj, { onlyVnpKeys = false } = {}) {
  const sorted = {};
  const keys = Object.keys(obj)
    .filter((k) => {
      if (onlyVnpKeys && !k.startsWith("vnp_")) return false;
      return obj[k] !== null && obj[k] !== undefined && obj[k] !== "";
    })
    .sort();

  for (const key of keys) {
    sorted[encodeURIComponent(key)] = encodeURIComponent(String(obj[key])).replace(/%20/g, "+");
  }
  return sorted;
}

function generateSignature(params, secretKey) {
  const signData = qs.stringify(params, { encode: false });
  return crypto.createHmac("sha512", secretKey).update(Buffer.from(signData, "utf-8")).digest("hex");
}

function createPaymentUrl({
  ipAddr,
  txnRef,
  amount,
  orderInfo,
  bankCode,
  expireDate: customExpireDate,
  locale = "vn",
}) {
  const tmnCode = process.env.VNP_TMN_CODE;
  const secretKey = process.env.VNP_HASH_SECRET;
  const vnpUrl = process.env.VNP_URL;
  const returnUrl = process.env.VNP_RETURN_URL;

  if (!tmnCode || !secretKey || !vnpUrl || !returnUrl) {
    throw new Error("Thiếu cấu hình biến môi trường VNPay (VNP_TMN_CODE, VNP_HASH_SECRET, VNP_URL, VNP_RETURN_URL)");
  }

  const date = new Date();
  const createDate = formatDate(date);
  const expireDate = customExpireDate
    ? formatDate(new Date(customExpireDate))
    : formatDate(new Date(date.getTime() + 15 * 60 * 1000));

  const vnpParams = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: tmnCode,
    vnp_Locale: locale,
    vnp_CurrCode: "VND",
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: "billpayment",
    vnp_Amount: Math.round(amount) * 100,
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: createDate,
    vnp_ExpireDate: expireDate,
    ...(bankCode ? { vnp_BankCode: bankCode } : {}),
  };

  const sortedParams = sortObject(vnpParams);
  sortedParams.vnp_SecureHash = generateSignature(sortedParams, secretKey);

  return `${vnpUrl}?${qs.stringify(sortedParams, { encode: false })}`;
}

function verifyReturnUrl(vnpParams) {
  const secretKey = process.env.VNP_HASH_SECRET;
  const secureHash = vnpParams?.vnp_SecureHash;

  if (!secureHash || !secretKey) return false;

  const params = { ...vnpParams };
  delete params.vnp_SecureHash;
  delete params.vnp_SecureHashType;

  const sortedParams = sortObject(params, { onlyVnpKeys: true });
  const calculatedHash = generateSignature(sortedParams, secretKey);

  return String(secureHash).toLowerCase() === calculatedHash.toLowerCase();
}

async function queryTransactionStatus({ txnRef, transactionDate, orderInfo, ipAddr = "127.0.0.1" }) {
  const tmnCode = process.env.VNP_TMN_CODE;
  const secretKey = process.env.VNP_HASH_SECRET;
  const apiUrl = process.env.VNP_API_URL || "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction";

  if (!tmnCode || !secretKey) {
    throw new Error("Thiếu cấu hình VNP_TMN_CODE hoặc VNP_HASH_SECRET để đối soát VNPay");
  }

  const requestId = `${formatDate()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const version = "2.1.0";
  const command = "querydr";
  const createDate = formatDate();
  const cleanOrderInfo = orderInfo || `Kiem tra giao dich ${txnRef}`;
  const cleanTxnDate = transactionDate || createDate;

  const rawData = [
    requestId,
    version,
    command,
    tmnCode,
    txnRef,
    cleanTxnDate,
    createDate,
    ipAddr,
    cleanOrderInfo,
  ].join("|");

  const secureHash = crypto
    .createHmac("sha512", secretKey)
    .update(Buffer.from(rawData, "utf-8"))
    .digest("hex");

  const payload = {
    vnp_RequestId: requestId,
    vnp_Version: version,
    vnp_Command: command,
    vnp_TmnCode: tmnCode,
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: cleanOrderInfo,
    vnp_TransactionDate: cleanTxnDate,
    vnp_CreateDate: createDate,
    vnp_IpAddr: ipAddr,
    vnp_SecureHash: secureHash,
  };

  const response = await axios.post(apiUrl, payload, {
    headers: { "Content-Type": "application/json" },
    timeout: 12000,
  });

  return response.data;
}

module.exports = {
  createPaymentUrl,
  verifyReturnUrl,
  queryTransactionStatus,
  getVnpayResponseMessage,
  sortObject,
  formatDate,
};
