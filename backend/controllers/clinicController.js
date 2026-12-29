const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const Clinic = require("../models/Clinic");
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { sqliteDbPath } = require("../config/environment");

const resolvedDbPath = path.isAbsolute(sqliteDbPath)
  ? sqliteDbPath
  : path.resolve(__dirname, "..", sqliteDbPath);

const openDatabase = () => new sqlite3.Database(resolvedDbPath);

const listClinics = async (req, res, next) => {
  try {
    const filter = { status: "approved" };
    if (req.query.city) {
      filter.city = new RegExp(req.query.city, "i");
    }
    if (req.query.search) {
      filter.$or = [
        { name: new RegExp(req.query.search, "i") },
        { description: new RegExp(req.query.search, "i") },
      ];
    }

    const clinics = await Clinic.find(filter)
      .select("-rejectionReason")
      .sort({ createdAt: -1 });
    const doctorCounts = await Doctor.aggregate([
      {
        $match: {
          clinicId: { $in: clinics.map((clinic) => clinic._id) },
          isAvailable: true,
        },
      },
      { $group: { _id: "$clinicId", count: { $sum: 1 } } },
    ]);
    const countsByClinic = new Map(
      doctorCounts.map((entry) => [String(entry._id), entry.count])
    );
    const clinicsWithDoctorCount = clinics.map((clinic) => ({
      ...clinic.toObject(),
      doctorCount: countsByClinic.get(String(clinic._id)) || 0,
    }));
    res.status(200).json({ success: true, clinics: clinicsWithDoctorCount });
  } catch (error) {
    next(error);
  }
};

const getSpecializations = (req, res, next) => {
  const db = openDatabase();
  db.all("SELECT id, name FROM specializations ORDER BY name", (error, rows) => {
    db.close();
    if (error) return next(error);
    res.status(200).json({ success: true, specializations: rows });
  });
};

const getClinic = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!clinic) {
      throw new ApiError(404, "Approved clinic not found");
    }

    const doctors = await Doctor.find({ clinicId: clinic._id, isAvailable: true }).populate(
      "userId",
      "name email"
    );

    const db = openDatabase();
    db.all(
      "SELECT id, service_name FROM clinic_services WHERE clinic_id = ?",
      [String(clinic._id)],
      (error, services) => {
        db.close();
        if (error) return next(error);
        res.status(200).json({
          success: true,
          clinic,
          doctors,
          services,
        });
      }
    );
  } catch (error) {
    next(error);
  }
};

const getMyProfile = async (req, res, next) => {
  try {
    if (!req.user.clinicId) {
      throw new ApiError(404, "Clinic profile not found");
    }
    const clinic = await Clinic.findById(req.user.clinicId);
    if (!clinic) throw new ApiError(404, "Clinic not found");
    res.status(200).json({ success: true, clinic });
  } catch (error) {
    next(error);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    if (!req.user.clinicId) {
      throw new ApiError(404, "Clinic profile not found");
    }

    const allowedFields = [
      "name",
      "address",
      "city",
      "phone",
      "description",
      "registrationNumber",
    ];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const clinic = await Clinic.findOneAndUpdate(
      { _id: req.user.clinicId, ownerId: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!clinic) throw new ApiError(404, "Clinic not found");
    res.status(200).json({ success: true, clinic });
  } catch (error) {
    next(error);
  }
};

const addService = (req, res, next) => {
  if (!req.user.clinicId) return next(new ApiError(404, "Clinic profile not found"));
  if (!req.body.service_name) return next(new ApiError(400, "Service name is required"));

  const db = openDatabase();
  db.run(
    "INSERT INTO clinic_services (clinic_id, service_name) VALUES (?, ?)",
    [String(req.user.clinicId), req.body.service_name],
    function (error) {
      db.close();
      if (error) return next(error);
      res.status(201).json({
        success: true,
        service: { id: this.lastID, clinic_id: req.user.clinicId, service_name: req.body.service_name },
      });
    }
  );
};

const deleteService = (req, res, next) => {
  if (!req.user.clinicId) return next(new ApiError(404, "Clinic profile not found"));

  const db = openDatabase();
  db.run(
    "DELETE FROM clinic_services WHERE id = ? AND clinic_id = ?",
    [req.params.serviceId, String(req.user.clinicId)],
    function (error) {
      db.close();
      if (error) return next(error);
      if (this.changes === 0) return next(new ApiError(404, "Service not found"));
      res.status(200).json({ success: true, message: "Service deleted" });
    }
  );
};

const createDoctor = async (req, res, next) => {
  try {
    if (!req.user.clinicId) {
      throw new ApiError(404, "Clinic profile not found");
    }

    const { name, email, password, phone, specialization, qualification,
      experienceYears, consultationFee, slotDurationMinutes, workingDays,
      startTime, endTime, bio } = req.body;

    if (!name || !email || !password || !specialization || !qualification || consultationFee === undefined) {
      throw new ApiError(400, "Name, email, password, specialization, qualification, and consultation fee are required");
    }

    const user = await User.create({
      name, email, password, phone, role: "doctor", clinicId: req.user.clinicId,
    });

    try {
      const doctor = await Doctor.create({
        userId: user._id,
        clinicId: req.user.clinicId,
        specialization,
        qualification,
        experienceYears,
        consultationFee,
        slotDurationMinutes,
        workingDays,
        startTime,
        endTime,
        bio,
      });

      res.status(201).json({ success: true, doctor });
    } catch (error) {
      await User.findByIdAndDelete(user._id);
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

const listMyDoctors = async (req, res, next) => {
  try {
    if (!req.user.clinicId) {
      throw new ApiError(404, "Clinic profile not found");
    }
    const doctors = await Doctor.find({ clinicId: req.user.clinicId }).populate(
      "userId",
      "name email phone"
    );
    res.status(200).json({ success: true, doctors });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listClinics,
  getSpecializations,
  getClinic,
  getMyProfile,
  updateMyProfile,
  addService,
  deleteService,
  createDoctor,
  listMyDoctors,
};
