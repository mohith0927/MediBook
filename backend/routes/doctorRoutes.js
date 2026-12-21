const express = require("express");
const auth = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const {
  listDoctors,
  getDoctorSlots,
  getMyProfile,
  updateSchedule,
} = require("../controllers/doctorController");

const router = express.Router();

router.get("/me/profile", auth, authorize("doctor"), getMyProfile);
router.put("/me/schedule", auth, authorize("doctor"), updateSchedule);

router.get("/", listDoctors);
router.get("/:id/slots", getDoctorSlots);

module.exports = router;
