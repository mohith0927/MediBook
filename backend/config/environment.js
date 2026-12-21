require("dotenv").config();

const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  sqliteDbPath: process.env.SQLITE_DB_PATH || "./data/medibook.sqlite",
};

module.exports = config;
