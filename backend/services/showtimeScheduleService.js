const Movie = require("../models/Movie");
const Studio = require("../models/Studio");
const Bioskop = require("../models/Bioskop");
const Showtime = require("../models/Showtime");
const { addDaysToDateStr } = require("./adminAnalyticsService");

const CLEANUP_BUFFER_MINUTES = 15;
const VALID_FORMATS = new Set(["2D", "3D", "IMAX", "4DX"]);
const VALID_LANGUAGES = new Set(["sub", "dub"]);

function pad2(num) {
  return String(num).padStart(2, "0");
}

function isValidDateStr(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return utc.getUTCFullYear() === y && utc.getUTCMonth() === m - 1 && utc.getUTCDate() === d;
}

function toDateStr(input) {
  if (!input) return null;
  if (input instanceof Date) {
    return isNaN(input.getTime()) ? null : input.toISOString().slice(0, 10);
  }
  const str = String(input).trim().slice(0, 10);
  return isValidDateStr(str) ? str : null;
}

function parseTimeToMinutes(timeStr) {
  if (typeof timeStr !== "string") return null;
  const match = timeStr.trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatMinutesToTime(minutesFromMidnight) {
  const wrapped = ((minutesFromMidnight % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${pad2(hh)}:${pad2(mm)}`;
}

function dateStrToEpochMinutes(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 60000);
}

function buildScheduleInterval({ dateStr, startTime, durationMinutes = 120, bufferMinutes = CLEANUP_BUFFER_MINUTES }) {
  const startOfDayOffset = parseTimeToMinutes(startTime);
  if (startOfDayOffset === null || !isValidDateStr(dateStr)) {
    return null;
  }
  const safeDuration = Math.max(1, Number(durationMinutes) || 120);
  const baseEpochMin = dateStrToEpochMinutes(dateStr);
  const startAbs = baseEpochMin + startOfDayOffset;
  const endAbs = startAbs + safeDuration + bufferMinutes;

  return {
    startAbs,
    endAbs,
    endTime: formatMinutesToTime(startOfDayOffset + safeDuration),
    cleanupEndTime: formatMinutesToTime(startOfDayOffset + safeDuration + bufferMinutes),
  };
}

function intervalsOverlap(a, b) {
  return a.startAbs < b.endAbs && b.startAbs < a.endAbs;
}

function showtimeDayRangeUtc(fromStr, toStr = fromStr) {
  return {
    $gte: new Date(`${fromStr}T00:00:00.000Z`),
    $lte: new Date(`${toStr}T23:59:59.999Z`),
  };
}

function isWeekendDateStr(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 || day === 5 || day === 6; // CN, T6, T7
}

async function validateMovieBioskopStudio({ movieId, bioskopId, studioId, requireActive = true }) {
  const [movie, bioskop, studio] = await Promise.all([
    Movie.findById(movieId).select("title duration status"),
    Bioskop.findById(bioskopId).select("name isActive"),
    Studio.findById(studioId).select("name bioskopId screenType totalSeats status"),
  ]);

  if (!movie) {
    const err = new Error("Không tìm thấy phim đã chọn");
    err.statusCode = 404;
    throw err;
  }
  if (!bioskop) {
    const err = new Error("Không tìm thấy rạp chiếu phim đã chọn");
    err.statusCode = 404;
    throw err;
  }
  if (!studio) {
    const err = new Error("Không tìm thấy phòng chiếu đã chọn");
    err.statusCode = 404;
    throw err;
  }
  if (String(studio.bioskopId) !== String(bioskop._id)) {
    const err = new Error(`Phòng "${studio.name}" không thuộc rạp "${bioskop.name}"`);
    err.statusCode = 400;
    throw err;
  }

  if (requireActive) {
    if (!bioskop.isActive) {
      const err = new Error(`Rạp "${bioskop.name}" đang tạm ngưng hoạt động, không thể xếp suất chiếu mới`);
      err.statusCode = 400;
      throw err;
    }
    if (studio.status !== "active") {
      const statusLabel = studio.status === "maintenance" ? "đang bảo trì" : "đã ngừng hoạt động";
      const err = new Error(`Phòng "${studio.name}" hiện ${statusLabel}, không thể xếp suất chiếu mới`);
      err.statusCode = 400;
      throw err;
    }
  }

  return { movie, bioskop, studio };
}

async function fetchNearbyStudioIntervals({ studioId, dateStr, excludeShowtimeId = null }) {
  const prevDateStr = addDaysToDateStr(dateStr, -1);
  const nextDateStr = addDaysToDateStr(dateStr, 1);

  const query = {
    studioId,
    date: showtimeDayRangeUtc(prevDateStr, nextDateStr),
  };
  if (excludeShowtimeId) {
    query._id = { $ne: excludeShowtimeId };
  }

  const existing = await Showtime.find(query)
    .populate("movieId", "title duration")
    .select("movieId date startTime")
    .lean();

  return existing
    .map((item) => {
      const itemDateStr = toDateStr(item.date);
      const duration = item.movieId?.duration || 120;
      const interval = buildScheduleInterval({
        dateStr: itemDateStr,
        startTime: item.startTime,
        durationMinutes: duration,
      });
      if (!interval) return null;
      return {
        ...interval,
        showtimeId: item._id,
        dateStr: itemDateStr,
        startTime: item.startTime,
        movieTitle: item.movieId?.title || "Phim khác",
      };
    })
    .filter(Boolean);
}

function formatConflictMessage(conflict) {
  return `Trùng lịch với phim "${conflict.movieTitle}" (${conflict.startTime}–${conflict.endTime}, dọn phòng đến ${conflict.cleanupEndTime})`;
}

async function assertNoStudioConflict({
  studioId,
  dateStr,
  startTime,
  movieDuration,
  excludeShowtimeId = null,
}) {
  const candidate = buildScheduleInterval({
    dateStr,
    startTime,
    durationMinutes: movieDuration,
  });
  if (!candidate) {
    const err = new Error("Ngày chiếu hoặc giờ chiếu không hợp lệ (định dạng HH:mm)");
    err.statusCode = 400;
    throw err;
  }

  const existingIntervals = await fetchNearbyStudioIntervals({
    studioId,
    dateStr,
    excludeShowtimeId,
  });

  const conflict = existingIntervals.find((existing) => intervalsOverlap(candidate, existing));
  if (conflict) {
    const err = new Error(formatConflictMessage(conflict));
    err.statusCode = 409;
    throw err;
  }

  return candidate;
}

module.exports = {
  CLEANUP_BUFFER_MINUTES,
  VALID_FORMATS,
  VALID_LANGUAGES,
  isValidDateStr,
  toDateStr,
  parseTimeToMinutes,
  formatMinutesToTime,
  buildScheduleInterval,
  intervalsOverlap,
  showtimeDayRangeUtc,
  isWeekendDateStr,
  validateMovieBioskopStudio,
  fetchNearbyStudioIntervals,
  formatConflictMessage,
  assertNoStudioConflict,
};
