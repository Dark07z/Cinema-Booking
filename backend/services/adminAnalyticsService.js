const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Bioskop = require("../models/Bioskop");
const Showtime = require("../models/Showtime");
const User = require("../models/User");
const {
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
} = require("../utils/vnDate");

const VALID_RANGES = new Set(["today", "7d", "30d", "month", "custom"]);
const MAX_CUSTOM_RANGE_DAYS = 366;

function formatShortDayLabel(dateStr) {
  const [, month, day] = dateStr.split("-");
  return `${day}/${month}`;
}

function resolveDateRanges({ range = "30d", from, to } = {}) {
  const normalizedRange = VALID_RANGES.has(range) ? range : "30d";
  const todayStr = toVnDateStr();

  let curFromStr;
  let curToStr;
  let prevFromStr;
  let prevToStr;
  let granularity = "day";

  if (normalizedRange === "today") {
    curFromStr = todayStr;
    curToStr = todayStr;
    prevFromStr = addDaysToDateStr(todayStr, -1);
    prevToStr = prevFromStr;
    granularity = "hour";
  } else if (normalizedRange === "7d") {
    curToStr = todayStr;
    curFromStr = addDaysToDateStr(todayStr, -6);
    prevToStr = addDaysToDateStr(curFromStr, -1);
    prevFromStr = addDaysToDateStr(prevToStr, -6);
  } else if (normalizedRange === "month") {
    curToStr = todayStr;
    curFromStr = `${todayStr.slice(0, 8)}01`;

    const [year, month, day] = todayStr.split("-").map(Number);
    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevMonthLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
    const prevEndDay = Math.min(day, prevMonthLastDay);

    prevFromStr = `${prevYear}-${pad2(prevMonth)}-01`;
    prevToStr = `${prevYear}-${pad2(prevMonth)}-${pad2(prevEndDay)}`;
  } else if (normalizedRange === "custom") {
    if (!isValidDateStr(from) || !isValidDateStr(to)) {
      const err = new Error("Khoảng ngày tùy chọn không hợp lệ (định dạng YYYY-MM-DD)");
      err.statusCode = 400;
      throw err;
    }
    if (from > to) {
      const err = new Error("Ngày bắt đầu không được lớn hơn ngày kết thúc");
      err.statusCode = 400;
      throw err;
    }
    const span = daysBetweenInclusive(from, to);
    if (span > MAX_CUSTOM_RANGE_DAYS) {
      const err = new Error(`Khoảng thời gian tùy chọn tối đa ${MAX_CUSTOM_RANGE_DAYS} ngày`);
      err.statusCode = 400;
      throw err;
    }
    curFromStr = from;
    curToStr = to;
    prevToStr = addDaysToDateStr(from, -1);
    prevFromStr = addDaysToDateStr(prevToStr, -(span - 1));
    granularity = span === 1 ? "hour" : "day";
  } else {
    curToStr = todayStr;
    curFromStr = addDaysToDateStr(todayStr, -29);
    prevToStr = addDaysToDateStr(curFromStr, -1);
    prevFromStr = addDaysToDateStr(prevToStr, -29);
  }

  return {
    range: normalizedRange,
    granularity,
    current: {
      fromStr: curFromStr,
      toStr: curToStr,
      startUtc: vnStartOfDay(curFromStr),
      endUtc: vnEndOfDay(curToStr),
      showtimeStart: showtimeStartOfDay(curFromStr),
      showtimeEnd: showtimeEndOfDay(curToStr),
    },
    previous: {
      fromStr: prevFromStr,
      toStr: prevToStr,
      startUtc: vnStartOfDay(prevFromStr),
      endUtc: vnEndOfDay(prevToStr),
      showtimeStart: showtimeStartOfDay(prevFromStr),
      showtimeEnd: showtimeEndOfDay(prevToStr),
    },
  };
}

function calcDeltaPercent(current, previous) {
  if (!previous) {
    return current === 0 ? 0 : null;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function calcDeltaPoints(current, previous, hasPreviousBase) {
  if (!hasPreviousBase) return null;
  return Math.round((current - previous) * 10) / 10;
}

function buildConfirmedBookingsBasePipeline({ startUtc, endUtc, bioskopObjectId }) {
  return [
    { $match: { status: "confirmed" } },
    {
      $lookup: {
        from: "showtimes",
        localField: "showtimeId",
        foreignField: "_id",
        as: "showtime",
      },
    },
    { $unwind: { path: "$showtime", preserveNullAndEmptyArrays: false } },
    ...(bioskopObjectId ? [{ $match: { "showtime.bioskopId": bioskopObjectId } }] : []),
    {
      $lookup: {
        from: "transactions",
        let: { bId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$bookingId", "$$bId"] }, status: "success" } },
          { $sort: { paymentDate: -1, createdAt: -1 } },
          { $limit: 1 },
          { $project: { paymentDate: 1, paymentMethod: 1 } },
        ],
        as: "tx",
      },
    },
    {
      $addFields: {
        txDoc: { $arrayElemAt: ["$tx", 0] },
      },
    },
    {
      $addFields: {
        effectiveDate: { $ifNull: ["$txDoc.paymentDate", "$createdAt"] },
        paymentMethod: { $ifNull: ["$txDoc.paymentMethod", "vnpay"] },
        rawTicketSum: {
          $sum: {
            $map: {
              input: { $ifNull: ["$seats", []] },
              as: "s",
              in: { $ifNull: ["$$s.price", 0] },
            },
          },
        },
        fnbGross: {
          $sum: {
            $map: {
              input: { $ifNull: ["$concessions", []] },
              as: "c",
              in: {
                $multiply: [
                  { $ifNull: ["$$c.price", 0] },
                  { $ifNull: ["$$c.quantity", 0] },
                ],
              },
            },
          },
        },
        discountAmount: { $ifNull: ["$discount.amount", 0] },
        ticketsCount: { $size: { $ifNull: ["$seats", []] } },
        capacityCount: {
          $sum: {
            $map: {
              input: { $ifNull: ["$seats", []] },
              as: "s",
              in: { $cond: [{ $eq: ["$$s.seatType", "couple"] }, 2, 1] },
            },
          },
        },
      },
    },
    {
      $addFields: {
        ticketGross: {
          $cond: [
            { $gt: ["$rawTicketSum", 0] },
            "$rawTicketSum",
            {
              $max: [
                0,
                {
                  $subtract: [
                    { $add: [{ $ifNull: ["$totalPrice", 0] }, "$discountAmount"] },
                    "$fnbGross",
                  ],
                },
              ],
            },
          ],
        },
      },
    },
    {
      $match: {
        effectiveDate: { $gte: startUtc, $lte: endUtc },
      },
    },
  ];
}

function buildFilledTimeSeries(rawBuckets, { fromStr, toStr, granularity }) {
  const bucketMap = new Map(rawBuckets.map((b) => [b._id, b]));
  const result = [];

  if (granularity === "hour") {
    for (let hour = 0; hour < 24; hour += 1) {
      const key = pad2(hour);
      const found = bucketMap.get(key);
      result.push({
        key,
        label: `${key}:00`,
        revenue: found?.revenue || 0,
        ticketRevenue: found?.ticketRevenue || 0,
        fnbRevenue: found?.fnbRevenue || 0,
        discount: found?.discount || 0,
        tickets: found?.tickets || 0,
        orders: found?.orders || 0,
      });
    }
    return result;
  }

  const totalDays = daysBetweenInclusive(fromStr, toStr);
  for (let offset = 0; offset < totalDays; offset += 1) {
    const key = addDaysToDateStr(fromStr, offset);
    const found = bucketMap.get(key);
    result.push({
      key,
      label: formatShortDayLabel(key),
      revenue: found?.revenue || 0,
      ticketRevenue: found?.ticketRevenue || 0,
      fnbRevenue: found?.fnbRevenue || 0,
      discount: found?.discount || 0,
      tickets: found?.tickets || 0,
      orders: found?.orders || 0,
    });
  }
  return result;
}

async function getPeriodOccupancy({ showtimeStart, showtimeEnd, bioskopObjectId }) {
  const matchStage = {
    isActive: true,
    date: { $gte: showtimeStart, $lte: showtimeEnd },
    ...(bioskopObjectId ? { bioskopId: bioskopObjectId } : {}),
  };

  const rows = await Showtime.aggregate([
    { $match: matchStage },
    {
      $lookup: {
        from: "studios",
        localField: "studioId",
        foreignField: "_id",
        as: "studio",
      },
    },
    {
      $addFields: {
        studioCapacity: {
          $ifNull: [{ $arrayElemAt: ["$studio.totalSeats", 0] }, 100],
        },
      },
    },
    {
      $lookup: {
        from: "bookings",
        let: { stId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$showtimeId", "$$stId"] },
              status: "confirmed",
            },
          },
          {
            $project: {
              capacityCount: {
                $sum: {
                  $map: {
                    input: { $ifNull: ["$seats", []] },
                    as: "s",
                    in: { $cond: [{ $eq: ["$$s.seatType", "couple"] }, 2, 1] },
                  },
                },
              },
            },
          },
        ],
        as: "confirmedBookings",
      },
    },
    {
      $addFields: {
        soldCapacity: { $sum: "$confirmedBookings.capacityCount" },
      },
    },
    {
      $group: {
        _id: "$movieId",
        showtimesCount: { $sum: 1 },
        totalCapacity: { $sum: "$studioCapacity" },
        occupiedCapacity: { $sum: "$soldCapacity" },
      },
    },
  ]);

  let totalShowtimes = 0;
  let totalCapacity = 0;
  let occupiedCapacity = 0;
  const byMovie = new Map();

  for (const row of rows) {
    totalShowtimes += row.showtimesCount;
    totalCapacity += row.totalCapacity;
    occupiedCapacity += row.occupiedCapacity;

    const movieRate =
      row.totalCapacity > 0
        ? Math.min(100, Math.round((row.occupiedCapacity / row.totalCapacity) * 1000) / 10)
        : 0;

    byMovie.set(String(row._id), {
      showtimesCount: row.showtimesCount,
      totalCapacity: row.totalCapacity,
      occupiedCapacity: row.occupiedCapacity,
      occupancyRate: movieRate,
    });
  }

  const occupancyRate =
    totalCapacity > 0
      ? Math.min(100, Math.round((occupiedCapacity / totalCapacity) * 1000) / 10)
      : 0;

  return {
    totalShowtimes,
    totalCapacity,
    occupiedCapacity,
    occupancyRate,
    byMovie,
  };
}

async function getPeriodSummaryOnly({ startUtc, endUtc, bioskopObjectId }) {
  const [row] = await Booking.aggregate([
    ...buildConfirmedBookingsBasePipeline({ startUtc, endUtc, bioskopObjectId }),
    {
      $group: {
        _id: null,
        netRevenue: { $sum: "$totalPrice" },
        ticketGross: { $sum: "$ticketGross" },
        fnbGross: { $sum: "$fnbGross" },
        discountTotal: { $sum: "$discountAmount" },
        ticketsSold: { $sum: "$ticketsCount" },
        capacitySold: { $sum: "$capacityCount" },
        ordersCount: { $sum: 1 },
      },
    },
  ]);

  return (
    row || {
      netRevenue: 0,
      ticketGross: 0,
      fnbGross: 0,
      discountTotal: 0,
      ticketsSold: 0,
      capacitySold: 0,
      ordersCount: 0,
    }
  );
}

async function getExecutiveAnalytics({ range, from, to, bioskopId } = {}) {
  let bioskopObjectId = null;
  if (bioskopId && bioskopId !== "all") {
    if (!mongoose.Types.ObjectId.isValid(bioskopId)) {
      const err = new Error("bioskopId không hợp lệ");
      err.statusCode = 400;
      throw err;
    }
    bioskopObjectId = new mongoose.Types.ObjectId(bioskopId);
  }

  const ranges = resolveDateRanges({ range, from, to });
  const seriesFormat = ranges.granularity === "hour" ? "%H" : "%Y-%m-%d";

  const [
    curFacetResult,
    prevSummary,
    cinemaRankingRaw,
    curOccupancy,
    prevOccupancy,
    curNewUsers,
    prevNewUsers,
    totalUsers,
    cinemas,
  ] = await Promise.all([
    Booking.aggregate([
      ...buildConfirmedBookingsBasePipeline({
        startUtc: ranges.current.startUtc,
        endUtc: ranges.current.endUtc,
        bioskopObjectId,
      }),
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                netRevenue: { $sum: "$totalPrice" },
                ticketGross: { $sum: "$ticketGross" },
                fnbGross: { $sum: "$fnbGross" },
                discountTotal: { $sum: "$discountAmount" },
                ticketsSold: { $sum: "$ticketsCount" },
                capacitySold: { $sum: "$capacityCount" },
                ordersCount: { $sum: 1 },
              },
            },
          ],
          series: [
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: seriesFormat,
                    date: "$effectiveDate",
                    timezone: VN_TIMEZONE,
                  },
                },
                revenue: { $sum: "$totalPrice" },
                ticketRevenue: { $sum: "$ticketGross" },
                fnbRevenue: { $sum: "$fnbGross" },
                discount: { $sum: "$discountAmount" },
                tickets: { $sum: "$ticketsCount" },
                orders: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          paymentMethods: [
            {
              $group: {
                _id: "$paymentMethod",
                count: { $sum: 1 },
                revenue: { $sum: "$totalPrice" },
              },
            },
            { $sort: { revenue: -1, count: -1 } },
          ],
          byFormat: [
            {
              $group: {
                _id: { $ifNull: ["$showtime.format", "2D"] },
                revenue: { $sum: "$totalPrice" },
                ticketsSold: { $sum: "$ticketsCount" },
                ordersCount: { $sum: 1 },
              },
            },
            { $sort: { revenue: -1, ticketsSold: -1 } },
          ],
          topMovies: [
            {
              $group: {
                _id: "$showtime.movieId",
                ordersCount: { $sum: 1 },
                ticketsSold: { $sum: "$ticketsCount" },
                capacitySold: { $sum: "$capacityCount" },
                revenue: { $sum: "$totalPrice" },
              },
            },
            { $sort: { revenue: -1, ticketsSold: -1 } },
            { $limit: 5 },
            {
              $lookup: {
                from: "movies",
                localField: "_id",
                foreignField: "_id",
                as: "movie",
              },
            },
            { $unwind: { path: "$movie", preserveNullAndEmptyArrays: true } },
            {
              $project: {
                movieId: "$_id",
                title: { $ifNull: ["$movie.title", "Phim đã xóa"] },
                poster: "$movie.poster",
                ageRating: "$movie.ageRating",
                genre: "$movie.genre",
                ordersCount: 1,
                ticketsSold: 1,
                capacitySold: 1,
                revenue: 1,
              },
            },
          ],
        },
      },
    ]),
    getPeriodSummaryOnly({
      startUtc: ranges.previous.startUtc,
      endUtc: ranges.previous.endUtc,
      bioskopObjectId,
    }),
    Booking.aggregate([
      ...buildConfirmedBookingsBasePipeline({
        startUtc: ranges.current.startUtc,
        endUtc: ranges.current.endUtc,
        bioskopObjectId: null,
      }),
      {
        $group: {
          _id: "$showtime.bioskopId",
          revenue: { $sum: "$totalPrice" },
          ticketsSold: { $sum: "$ticketsCount" },
          ordersCount: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1, ticketsSold: -1 } },
      {
        $lookup: {
          from: "bioskops",
          localField: "_id",
          foreignField: "_id",
          as: "bioskop",
        },
      },
      { $unwind: { path: "$bioskop", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          bioskopId: "$_id",
          name: { $ifNull: ["$bioskop.name", "Rạp không xác định"] },
          revenue: 1,
          ticketsSold: 1,
          ordersCount: 1,
        },
      },
    ]),
    getPeriodOccupancy({
      showtimeStart: ranges.current.showtimeStart,
      showtimeEnd: ranges.current.showtimeEnd,
      bioskopObjectId,
    }),
    getPeriodOccupancy({
      showtimeStart: ranges.previous.showtimeStart,
      showtimeEnd: ranges.previous.showtimeEnd,
      bioskopObjectId,
    }),
    User.countDocuments({
      createdAt: { $gte: ranges.current.startUtc, $lte: ranges.current.endUtc },
    }),
    User.countDocuments({
      createdAt: { $gte: ranges.previous.startUtc, $lte: ranges.previous.endUtc },
    }),
    User.countDocuments(),
    Bioskop.find().select("_id name isActive").sort({ name: 1 }).lean(),
  ]);

  const facet = curFacetResult[0] || {};
  const curSummary = facet.summary?.[0] || {
    netRevenue: 0,
    ticketGross: 0,
    fnbGross: 0,
    discountTotal: 0,
    ticketsSold: 0,
    capacitySold: 0,
    ordersCount: 0,
  };

  const curAov =
    curSummary.ordersCount > 0 ? Math.round(curSummary.netRevenue / curSummary.ordersCount) : 0;
  const prevAov =
    prevSummary.ordersCount > 0 ? Math.round(prevSummary.netRevenue / prevSummary.ordersCount) : 0;
  const avgSeatsPerOrder =
    curSummary.ordersCount > 0
      ? Math.round((curSummary.ticketsSold / curSummary.ordersCount) * 10) / 10
      : 0;

  const grossTotal = curSummary.ticketGross + curSummary.fnbGross;
  const totalChainRevenue = cinemaRankingRaw.reduce((sum, item) => sum + item.revenue, 0);
  const totalFormatRevenue = (facet.byFormat || []).reduce((sum, item) => sum + item.revenue, 0);
  const totalPayOrders = (facet.paymentMethods || []).reduce((sum, item) => sum + item.count, 0);

  const topMovies = (facet.topMovies || []).map((movie) => {
    const occ = curOccupancy.byMovie.get(String(movie.movieId));
    return {
      movieId: movie.movieId,
      title: movie.title,
      poster: movie.poster,
      ageRating: movie.ageRating || "P",
      genre: movie.genre || [],
      ordersCount: movie.ordersCount,
      ticketsSold: movie.ticketsSold,
      revenue: movie.revenue,
      showtimesCount: occ?.showtimesCount || 0,
      occupancyRate: occ?.occupancyRate ?? 0,
    };
  });

  const revenueByCinema = cinemaRankingRaw.map((c) => ({
    bioskopId: c.bioskopId,
    name: c.name,
    revenue: c.revenue,
    ticketsSold: c.ticketsSold,
    ordersCount: c.ordersCount,
    sharePercent:
      totalChainRevenue > 0 ? Math.round((c.revenue / totalChainRevenue) * 1000) / 10 : 0,
  }));

  const revenueByFormat = (facet.byFormat || []).map((f) => ({
    format: f._id || "2D",
    revenue: f.revenue,
    ticketsSold: f.ticketsSold,
    ordersCount: f.ordersCount,
    sharePercent:
      totalFormatRevenue > 0 ? Math.round((f.revenue / totalFormatRevenue) * 1000) / 10 : 0,
  }));

  const paymentMethods = (facet.paymentMethods || []).map((pm) => ({
    method: pm._id || "vnpay",
    count: pm.count,
    revenue: pm.revenue,
    sharePercent: totalPayOrders > 0 ? Math.round((pm.count / totalPayOrders) * 1000) / 10 : 0,
  }));

  return {
    filters: {
      range: ranges.range,
      from: ranges.current.fromStr,
      to: ranges.current.toStr,
      prevFrom: ranges.previous.fromStr,
      prevTo: ranges.previous.toStr,
      bioskopId: bioskopObjectId ? String(bioskopObjectId) : "all",
      granularity: ranges.granularity,
    },
    cinemas,
    kpis: {
      revenue: {
        value: curSummary.netRevenue,
        previous: prevSummary.netRevenue,
        deltaPercent: calcDeltaPercent(curSummary.netRevenue, prevSummary.netRevenue),
        ordersCount: curSummary.ordersCount,
      },
      ticketsSold: {
        value: curSummary.ticketsSold,
        previous: prevSummary.ticketsSold,
        deltaPercent: calcDeltaPercent(curSummary.ticketsSold, prevSummary.ticketsSold),
        capacitySold: curSummary.capacitySold,
        ordersCount: curSummary.ordersCount,
      },
      averageOrderValue: {
        value: curAov,
        previous: prevAov,
        deltaPercent: calcDeltaPercent(curAov, prevAov),
        avgSeatsPerOrder,
      },
      occupancyRate: {
        value: curOccupancy.occupancyRate,
        previous: prevOccupancy.occupancyRate,
        deltaPoints: calcDeltaPoints(
          curOccupancy.occupancyRate,
          prevOccupancy.occupancyRate,
          prevOccupancy.totalCapacity > 0
        ),
        occupiedCapacity: curOccupancy.occupiedCapacity,
        totalCapacity: curOccupancy.totalCapacity,
        showtimesCount: curOccupancy.totalShowtimes,
      },
      newUsers: {
        value: curNewUsers,
        previous: prevNewUsers,
        deltaPercent: calcDeltaPercent(curNewUsers, prevNewUsers),
        totalUsers,
      },
    },
    dailySeries: buildFilledTimeSeries(facet.series || [], {
      fromStr: ranges.current.fromStr,
      toStr: ranges.current.toStr,
      granularity: ranges.granularity,
    }),
    revenueBreakdown: {
      ticketGross: curSummary.ticketGross,
      fnbGross: curSummary.fnbGross,
      grossTotal,
      discountTotal: curSummary.discountTotal,
      netRevenue: curSummary.netRevenue,
      paymentMethods,
    },
    topMovies,
    revenueByCinema,
    revenueByFormat,
  };
}

module.exports = {
  resolveDateRanges,
  getExecutiveAnalytics,
};
