const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ==========================================
// 1. MIDDLEWARE PROTECT (Dành cho tất cả người dùng đã đăng nhập)
// ==========================================
exports.protect = async (req, res, next) => {
  const authorization = req.headers.authorization; // đoạn này lấy giá trị của header Authorization từ yêu cầu HTTP. Header này thường chứa token JWT được gửi từ phía client để xác thực người dùng.
  const bearerToken =
    authorization && authorization.startsWith("Bearer ")
      ? authorization.split(" ")[1] // nếu bắt đầu bằng Bearer thì lấy token sau Bearer, tách chuỗi bằng khoảng trắng và lấy phần tử thứ hai (index 1) là token.
      : null;
  const token = req.cookies?.token || bearerToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Không có quyền truy cập, vui lòng đăng nhập trước",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); //jwt.verify() dùng để xác thực token JWT. Nó kiểm tra xem token có hợp lệ và chưa hết hạn hay không. Nếu hợp lệ, nó giải mã token và trả về payload (thông tin người dùng) đã được mã hóa trong token.
    req.user = await User.findById(decoded.id).select("-password -refreshToken"); // gán vào req.user để controller hoặc middleware tiếp theo có thể truy cập thông tin người dùng. .select("-password -refreshToken") loại bỏ các trường password và refreshToken khỏi kết quả truy vấn, nhằm bảo vệ thông tin nhạy cảm của người dùng.

     if (req.user?.isLocked) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
      });
    }
    
    if (
      !req.user ||
      req.user.status !== "active" ||
      decoded.tokenVersion !== req.user.tokenVersion
    ) {
      return res.status(401).json({
        success: false,
        message: "Tài khoản không hoạt động hoặc phiên đăng nhập đã hết hạn",
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token không hợp lệ hoặc đã hết hạn",
    });
  }
};

// ==========================================
// 2. MIDDLEWARE REQUIRE ADMIN
// ==========================================
exports.requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: "Truy cập bị từ chối, chỉ dành riêng cho Quản trị viên",
    });
  }
};

// ==========================================
// 3. MIDDLEWARE REQUIRE STAFF ONLY
// ==========================================
exports.requireStaff = (req, res, next) => {
  if (req.user && req.user.role === "staff") {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: "Truy cập bị từ chối, chỉ dành riêng cho Nhân viên (Staff)",
    });
  }
};
