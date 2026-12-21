const express = require("express");
const auth = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const {
  listClinics,
  getSpecializations,
  getClinic,
  getMyProfile,
  updateMyProfile,
  addService,
  deleteService,
  createDoctor,
  listMyDoctors,
} = require("../controllers/clinicController");

const router = express.Router();

router.get("/specializations", getSpecializations);
router.get("/my/profile", auth, authorize("clinic_admin"), getMyProfile);
router.put("/my/profile", auth, authorize("clinic_admin"), updateMyProfile);
router.post("/my/services", auth, authorize("clinic_admin"), addService);
router.delete("/my/services/:serviceId", auth, authorize("clinic_admin"), deleteService);
router.post("/my/doctors", auth, authorize("clinic_admin"), createDoctor);
router.get("/my/doctors", auth, authorize("clinic_admin"), listMyDoctors);

router.get("/", listClinics);
router.get("/:id", getClinic);

module.exports = router;
