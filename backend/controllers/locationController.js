const Location = require("../models/Location");
const Bioskop = require("../models/Bioskop");

exports.getAllLocations = async (req, res) => {
  try {
    const locations = await Location.find().sort({ city: 1 });

    res.status(200).json({
      success: true,
      count: locations.length,
      data: locations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getLocationById = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy địa điểm",
      });
    }

    res.status(200).json({
      success: true,
      data: location,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.createLocation = async (req, res) => {
  try {
    const { city } = req.body;

    if (!city) {
      return res.status(400).json({
        success: false,
        message: "Tên thành phố là bắt buộc",
      });
    }

    const existingLocation = await Location.findOne({ city });

    if (existingLocation) {
      return res.status(409).json({
        success: false,
        message: "Thành phố này đã tồn tại",
      });
    }

    const location = await Location.create({ city });

    res.status(201).json({
      success: true,
      message: "Thêm địa điểm thành công",
      data: location,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateLocation = async (req, res) => {
  try {
    const { city } = req.body;

    const location = await Location.findByIdAndUpdate(
      req.params.id,
      { city },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy địa điểm",
      });
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật địa điểm thành công",
      data: location,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteLocation = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy địa điểm",
      });
    }

    const bioskopCount = await Bioskop.countDocuments({
      locationId: req.params.id,
    });

    if (bioskopCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa địa điểm đang có ${bioskopCount} rạp chiếu trực thuộc. Vui lòng xóa hoặc chuyển các rạp liên kết trước.`,
      });
    }

    await location.deleteOne();

    res.status(200).json({
      success: true,
      message: "Xóa địa điểm thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
