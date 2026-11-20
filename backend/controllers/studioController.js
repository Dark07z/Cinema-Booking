const Studio = require("../models/Studio");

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

    const studios = await Studio.find(query).populate("bioskopId", "name address");

    res.status(200).json({
      success: true,
      count: studios.length,
      data: studios,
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
    const studio = await Studio.findByIdAndDelete(req.params.id);

    if (!studio) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phòng chiếu",
      });
    }

    res.status(200).json({
      success: true,
      message: "Xóa phòng chiếu thành công",
    });
  } catch (error) {
    next(error);
  }
};
