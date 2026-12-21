const express = require("express");
const auth = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const {
  listClinics,
  approveClinic,
  rejectClinic,
  getStats,
} = require("../controllers/adminController");

const router = express.Router();

router.use(auth, authorize("super_admin"));
router.get("/clinics", listClinics);
router.patch("/clinics/:id/approve", approveClinic);
router.patch("/clinics/:id/reject", rejectClinic);
router.get("/stats", getStats);

module.exports = router;
