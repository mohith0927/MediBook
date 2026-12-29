const fs = require("fs");
const path = require("path");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

const uploadDirectory = path.join(__dirname, "..", "uploads", "prescriptions");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.floor(Math.random() * 1000000000)}${extension}`;
    callback(null, uniqueName);
  },
});

const fileFilter = (req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedExtensions = [".pdf", ".jpg", ".jpeg", ".png"];
  const allowedMimeTypes = ["application/pdf", "image/jpeg", "image/png"];

  if (!allowedExtensions.includes(extension)) {
    return callback(new ApiError(400, "Only PDF, JPG, JPEG, and PNG files are allowed"));
  }

  if (!allowedMimeTypes.includes(file.mimetype)) {
    return callback(new ApiError(400, "Only PDF, JPG, JPEG, and PNG files are allowed"));
  }

  callback(null, true);
};

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});
