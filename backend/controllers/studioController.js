const Studio = require("../models/Studio");
const Seat = require("../models/Seat");
const Showtime = require("../models/Showtime");

exports.getStudios = async (req, res, next) => {
  try {
    const { status, bioskopId, screenType } = req.query;

    let query = {};

    if (status) {
      query.status = status;
    }
    if (bioskopId) {
      query.bioskopId = bioskopId;
    }
    if (screenType) {
      query.screenType = screenType;
    }

    const studios = await Studio.find(query)
      .populate("bioskopId", "name address")
      .lean();

    const studioIds = studios.map((s) => s._id);
    const seatStats = studioIds.length
      ? await Seat.aggregate([
          { $match: { studioId: { $in: studioIds } } },
          {
            $group: {
              _id: "$studioId",
              generatedSeatsCount: { $sum: 1 },
              maintenanceSeatsCount: {
                $sum: { $cond: [{ $eq: ["$isActive", false] }, 1, 0] },
              },
            },
          },
        ])
      : [];

    const statsMap = new Map(
      seatStats.map((item) => [
        String(item._id),
        {
          generatedSeatsCount: item.generatedSeatsCount || 0,
          maintenanceSeatsCount: item.maintenanceSeatsCount || 0,
        },
      ])
    );

    const data = studios.map((studio) => {
      const stats = statsMap.get(String(studio._id)) || {
        generatedSeatsCount: 0,
        maintenanceSeatsCount: 0,
      };
      return {
        ...studio,
        generatedSeatsCount: stats.generatedSeatsCount,
        maintenanceSeatsCount: stats.maintenanceSeatsCount,
      };
    });

    res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    next(error);
  }
};

exports.getStudioById = async (req, res, next) => {
  try {
    const studio = await Studio.findById(req.params.id).populate("bioskopId", "name address");

    if (!studio) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phòng chiếu",
      });
    }

    res.status(200).json({
      success: true,
      data: studio,
    });
  } catch (error) {
    next(error);
  }
};

exports.createStudio = async (req, res, next) => {
  try {
    const studio = await Studio.create(req.body);

    res.status(201).json({
      success: true,
      message: "Thêm phòng chiếu thành công",
      data: studio,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateStudio = async (req, res, next) => {
  try {
    const studio = await Studio.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!studio) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phòng chiếu",
      });
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật phòng chiếu thành công",
      data: studio,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteStudio = async (req, res, next) => {
  try {
    const studio = await Studio.findById(req.params.id);

    if (!studio) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phòng chiếu",
      });
    }

    const showtimeCount = await Showtime.countDocuments({
      studioId: req.params.id,
    });

    if (showtimeCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa phòng chiếu đang có ${showtimeCount} suất chiếu liên kết. Vui lòng xóa các suất chiếu trước.`,
      });
    }

    await Seat.deleteMany({ studioId: req.params.id });
    await studio.deleteOne();

    res.status(200).json({
      success: true,
      message: "Xóa phòng chiếu thành công",
    });
  } catch (error) {
    next(error);
  }
};
