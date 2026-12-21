const express = require("express");
const auth = require("../middleware/auth");
const {
  registerPatient,
  registerClinic,
  login,
  getMe,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", registerPatient);
router.post("/register-clinic", registerClinic);
router.post("/login", login);
router.get("/me", auth, getMe);

module.exports = router;
