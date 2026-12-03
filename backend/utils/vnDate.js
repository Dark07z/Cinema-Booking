const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const VN_TIMEZONE = "+07:00";

function pad2(num) {
  return String(num).padStart(2, "0");
}

function toVnDateStr(date = new Date()) {
  return new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

function isValidDateStr(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function addDaysToDateStr(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`;
}

function daysBetweenInclusive(fromStr, toStr) {
  const [y1, m1, d1] = fromStr.split("-").map(Number);
  const [y2, m2, d2] = toStr.split("-").map(Number);
  const ms1 = Date.UTC(y1, m1 - 1, d1);
  const ms2 = Date.UTC(y2, m2 - 1, d2);
  return Math.floor((ms2 - ms1) / 86400000) + 1;
}

function vnStartOfDay(dateStr) {
  return new Date(`${dateStr}T00:00:00.000${VN_TIMEZONE}`);
}

function vnEndOfDay(dateStr) {
  return new Date(`${dateStr}T23:59:59.999${VN_TIMEZONE}`);
}

function showtimeStartOfDay(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function showtimeEndOfDay(dateStr) {
  return new Date(`${dateStr}T23:59:59.999Z`);
}

module.exports = {
  VN_TIMEZONE,
  pad2,
  toVnDateStr,
  isValidDateStr,
  addDaysToDateStr,
  daysBetweenInclusive,
  vnStartOfDay,
  vnEndOfDay,
  showtimeStartOfDay,
  showtimeEndOfDay,
};
