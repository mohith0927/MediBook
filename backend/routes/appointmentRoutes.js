const express = require("express");
const auth = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const upload = require("../middleware/upload");
const {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getClinicAppointments,
  exportClinicAppointments,
  uploadPrescription,
  updateAppointmentStatus,
  cancelAppointment,
} = require("../controllers/appointmentController");

const router = express.Router();

router.use(auth);

router.post("/", authorize("patient"), bookAppointment);
router.get("/my", authorize("patient"), getMyAppointments);
router.get("/doctor", authorize("doctor"), getDoctorAppointments);
router.get("/clinic/export", authorize("clinic_admin"), exportClinicAppointments);
router.get("/clinic", authorize("clinic_admin"), getClinicAppointments);
router.post("/:id/prescription", authorize("doctor"), upload.single("prescription"), uploadPrescription);
router.patch("/:id/status", authorize("doctor", "clinic_admin"), updateAppointmentStatus);
router.patch("/:id/cancel", authorize("patient", "doctor", "clinic_admin"), cancelAppointment);

module.exports = router;
