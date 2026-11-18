const crypto = require("crypto");

exports.generateRandomNumber = (length) => {
  let result = "";

  for (let i = 0; i < length; i += 1) {
    result += crypto.randomInt(0, 10);
  }

  return result;
};
