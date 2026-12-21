const mongoose = require("mongoose");
const { mongoUri } = require("./environment");

const connectMongoDB = async () => {
  try {
    if (!mongoUri) {
      throw new Error("MONGO_URI is missing in the environment variables");
    }

    await mongoose.connect(mongoUri);
    console.log("MongoDB Atlas connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectMongoDB;
