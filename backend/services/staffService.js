const crypto = require("crypto");
const StaffActivation = require("../models/StaffActivation");
const { generateRandomNumber } = require("../helpers/generate.helper");
const { sendStaffActivationOtp } = require("./emailService");

const hashOtp = (otp) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET chưa được cấu hình");
  }

  return crypto.createHmac("sha256", process.env.JWT_SECRET).update(otp).digest("hex");
};

exports.issueStaffActivationOtp = async (email) => {
  const otp = generateRandomNumber(6);
  const otpHash = hashOtp(otp);

  const activation = await StaffActivation.findOneAndUpdate(
    { email },
    {
      otpHash,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      attempts: 0,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  try {
    await sendStaffActivationOtp(email, otp);
  } catch (error) {
    await StaffActivation.deleteOne({ _id: activation._id, otpHash });
    throw error;
  }
};

exports.consumeStaffActivationOtp = async (email, otp) => {
  const activation = await StaffActivation.findOne({ email });
  const now = new Date();

  if (!activation || activation.expiresAt <= now || activation.attempts >= 5) {
    if (activation) {
      await StaffActivation.deleteOne({
        _id: activation._id,
        otpHash: activation.otpHash,
      });
    }
    return null;
  }

  const expectedHash = Buffer.from(activation.otpHash, "hex");
  const submittedHash = Buffer.from(hashOtp(otp), "hex");
  const isMatch =
    expectedHash.length === submittedHash.length &&
    crypto.timingSafeEqual(expectedHash, submittedHash);

  if (isMatch) {
    return StaffActivation.findOneAndDelete({
      _id: activation._id,
      otpHash: activation.otpHash,
      expiresAt: { $gt: now },
      attempts: { $lt: 5 },
    });
  }

  const updatedActivation = await StaffActivation.findOneAndUpdate(
    { _id: activation._id, attempts: { $lt: 5 }, expiresAt: { $gt: now } },
    { $inc: { attempts: 1 } },
    { new: true }
  );

  if (!updatedActivation || updatedActivation.attempts >= 5) {
    await StaffActivation.deleteOne({
      _id: activation._id,
      otpHash: activation.otpHash,
      attempts: { $gte: 5 },
    });
  }

  return null;
};
