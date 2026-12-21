const jwt = require("jsonwebtoken");
const { jwtSecret, jwtExpiresIn } = require("../config/environment");

const generateToken = (user) => {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is missing in the environment variables");
  }

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      clinicId: user.clinicId || null,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
};

module.exports = generateToken;
