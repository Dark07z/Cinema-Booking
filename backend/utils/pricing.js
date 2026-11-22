const POINT_VALUE_VND = 1000;
const MAX_POINTS_DISCOUNT_RATIO = 0.5;

const FNB_CATALOG = {
  "combo-solo": { name: "Combo Solo Tiết Kiệm", price: 69000 },
  "combo-couple": { name: "Combo Đôi Sweet Love", price: 99000 },
  "combo-party": { name: "Combo Gia Đình Party", price: 159000 },
  "popcorn-cheese": { name: "Bắp Rang Bơ Phô Mai Lắc", price: 45000 },
  "drink-coca": { name: "Nước Ngọt Coca / Sprite 32oz", price: 28000 },
};

const VOUCHER_CATALOG = {
  NCCVIP: { type: "percent", value: 0.15, applyTo: "ticket", desc: "Giảm 15% tiền vé xem phim (VIP)" },
  CHAOBANMOI: { type: "fixed", value: 20000, applyTo: "total", desc: "Giảm 20.000đ mừng bạn mới" },
  NCCLOVE: { type: "fixed", value: 10000, applyTo: "total", desc: "Giảm 10.000đ tri ân khán giả" },
};

function parseConcessions(rawConcessions = []) {
  if (!Array.isArray(rawConcessions)) return { validatedConcessions: [], fnbTotal: 0 };

  const validatedConcessions = [];
  let fnbTotal = 0;

  for (const item of rawConcessions) {
    const quantity = Math.max(0, parseInt(item.quantity, 10) || 0);
    if (quantity <= 0) continue;

    const matchedKey = Object.keys(FNB_CATALOG).find(
      (key) => key === item.id || FNB_CATALOG[key].name === item.name
    );

    if (matchedKey) {
      const catalogItem = FNB_CATALOG[matchedKey];
      fnbTotal += catalogItem.price * quantity;
      validatedConcessions.push({
        name: catalogItem.name,
        price: catalogItem.price,
        quantity,
      });
    }
  }

  return { validatedConcessions, fnbTotal };
}

function calculateVoucherDiscount(code, ticketTotal, subTotal) {
  if (!code) return { discount: 0, appliedCode: null };

  const cleanCode = String(code).trim().toUpperCase();
  const voucher = VOUCHER_CATALOG[cleanCode];
  if (!voucher) return { discount: 0, appliedCode: null };

  let discount = 0;
  if (voucher.type === "percent" && voucher.applyTo === "ticket") {
    discount = Math.round(ticketTotal * voucher.value);
  } else if (voucher.type === "fixed") {
    discount = Math.min(voucher.value, subTotal);
  }

  return { discount, appliedCode: cleanCode };
}

function calculatePointsDiscount(pointsToUse, userPoints, subTotal) {
  const maxAllowedPoints = Math.min(
    Math.max(0, userPoints),
    Math.floor((subTotal * MAX_POINTS_DISCOUNT_RATIO) / POINT_VALUE_VND)
  );
  const validatedPoints = Math.min(Math.max(0, parseInt(pointsToUse, 10) || 0), maxAllowedPoints);

  return {
    pointsUsed: validatedPoints,
    discount: validatedPoints * POINT_VALUE_VND,
  };
}

function calculateOrderTotal({
  ticketTotal = 0,
  rawConcessions = [],
  rawVoucherCode = null,
  pointsToUse = 0,
  userLoyaltyPoints = 0,
}) {
  const { validatedConcessions, fnbTotal } = parseConcessions(rawConcessions);
  const subTotal = ticketTotal + fnbTotal;

  const voucher = calculateVoucherDiscount(rawVoucherCode, ticketTotal, subTotal);
  const points = calculatePointsDiscount(pointsToUse, userLoyaltyPoints, subTotal);

  const totalDiscount = voucher.discount + points.discount;
  const finalTotal = Math.max(0, subTotal - totalDiscount);

  return {
    ticketTotal,
    fnbTotal,
    subTotal,
    concessions: validatedConcessions,
    discount: {
      voucherCode: voucher.appliedCode,
      pointsUsed: points.pointsUsed,
      amount: totalDiscount,
    },
    finalTotal,
  };
}

module.exports = {
  FNB_CATALOG,
  VOUCHER_CATALOG,
  calculateOrderTotal,
};
