const crypto = require("crypto");
const qs = require("qs");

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

function sortObject(obj) {
  const sorted = {};
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== null && obj[k] !== undefined && obj[k] !== "")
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

  const sortedParams = sortObject(params);
  const calculatedHash = generateSignature(sortedParams, secretKey);

  return secureHash.toLowerCase() === calculatedHash.toLowerCase();
}

module.exports = { createPaymentUrl, verifyReturnUrl, sortObject, formatDate };
