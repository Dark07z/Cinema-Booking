const Bioskop = require("../models/Bioskop");
const Studio = require("../models/Studio");

exports.getAllBioskop = async (req, res) => {
  try {
    let query = {};
    if (req.query.all !== "true") {
      query.isActive = true;
    }

    const bioskop = await Bioskop.find(query).populate("locationId");

    res.status(200).json({
      success: true,
      count: bioskop.length,
      data: bioskop,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getBioskopById = async (req, res) => {
  try {
    const bioskop = await Bioskop.findById(req.params.id).populate("locationId");

    if (!bioskop)
      return res.status(404).json({
        message: "Không tìm thấy rạp chiếu phim",
      });

    const studios = await Studio.find({ bioskopId: bioskop._id });

    res.status(200).json({
      success: true,
      data: {
        ...bioskop.toObject(),
        studios,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createBioskop = async (req, res) => {
  try {
    const bioskop = await Bioskop.create(req.body);

    res.status(201).json({
      success: true,
      message: "Thêm rạp chiếu phim thành công",
      data: bioskop,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateBioskop = async (req, res) => {
  try {
    const bioskop = await Bioskop.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!bioskop)
      return res.status(404).json({
        message: "Không tìm thấy rạp chiếu phim",
      });

    res.status(200).json({
      success: true,
      message: "Cập nhật rạp chiếu phim thành công",
      data: bioskop,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteBioskop = async (req, res) => {
  try {
    const bioskop = await Bioskop.findByIdAndDelete(req.params.id);

    if (!bioskop)
      return res.status(404).json({
        message: "Không tìm thấy rạp chiếu phim",
      });

    res.status(200).json({
      success: true,
      message: "Xóa rạp chiếu phim thành công",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
