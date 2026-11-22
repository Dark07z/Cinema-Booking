const crypto = require("crypto");

function generateBookingCode() {
  const now = new Date();
  const datePart =
    `${now.getFullYear()}` +
    `${String(now.getMonth() + 1).padStart(2, "0")}` +
    `${String(now.getDate()).padStart(2, "0")}`;
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `BK-${datePart}-${randomPart}`;
}

module.exports = generateBookingCode;
