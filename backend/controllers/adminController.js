const Clinic = require("../models/Clinic");
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const ApiError = require("../utils/ApiError");

const listClinics = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) {
      if (!["pending", "approved", "rejected"].includes(req.query.status)) {
        throw new ApiError(400, "Invalid clinic status");
      }
      filter.status = req.query.status;
    }

    const clinics = await Clinic.find(filter).populate(
      "ownerId",
      "name email phone"
    );

    res.status(200).json({ success: true, clinics });
  } catch (error) {
    next(error);
  }
};

const approveClinic = async (req, res, next) => {
  try {
    const clinic = await Clinic.findByIdAndUpdate(
      req.params.id,
      { status: "approved", rejectionReason: "" },
      { new: true, runValidators: true }
    );

    if (!clinic) {
      throw new ApiError(404, "Clinic not found");
    }

    res.status(200).json({ success: true, clinic });
  } catch (error) {
    next(error);
  }
};

const rejectClinic = async (req, res, next) => {
  try {
    if (!req.body.rejectionReason) {
      throw new ApiError(400, "Rejection reason is required");
    }

    const clinic = await Clinic.findByIdAndUpdate(
      req.params.id,
      { status: "rejected", rejectionReason: req.body.rejectionReason },
      { new: true, runValidators: true }
    );

    if (!clinic) {
      throw new ApiError(404, "Clinic not found");
    }

    res.status(200).json({ success: true, clinic });
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const [
      totalClinics,
      pendingClinics,
      approvedClinics,
      totalDoctors,
      totalPatients,
      totalAppointments,
    ] = await Promise.all([
      Clinic.countDocuments(),
      Clinic.countDocuments({ status: "pending" }),
      Clinic.countDocuments({ status: "approved" }),
      Doctor.countDocuments(),
      User.countDocuments({ role: "patient" }),
      Appointment.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalClinics,
        pendingClinics,
        approvedClinics,
        totalDoctors,
        totalPatients,
        totalAppointments,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { listClinics, approveClinic, rejectClinic, getStats };
