const Doctor = require("../models/Doctor");
const Clinic = require("../models/Clinic");
const Appointment = require("../models/Appointment");
const ApiError = require("../utils/ApiError");
const generateSlots = require("../utils/slotGenerator");

const listDoctors = async (req, res, next) => {
  try {
    const filter = { isAvailable: true };
    if (req.query.specialization) {
      filter.specialization = new RegExp(req.query.specialization, "i");
    }

    const clinicFilter = { status: "approved" };
    if (req.query.clinicId) clinicFilter._id = req.query.clinicId;
    if (req.query.city) {
      clinicFilter.city = new RegExp(req.query.city, "i");
    }
    const approvedClinics = await Clinic.find(clinicFilter, "_id");
    filter.clinicId = { $in: approvedClinics.map((clinic) => clinic._id) };

    const doctors = await Doctor.find(filter)
      .populate("userId", "name email")
      .populate("clinicId", "name city address imageUrl logoUrl")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, doctors });
  } catch (error) {
    next(error);
  }
};

const getDoctorSlots = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ApiError(400, "A valid date in YYYY-MM-DD format is required");
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) throw new ApiError(404, "Doctor not found");

    const slots = generateSlots(
      doctor.startTime,
      doctor.endTime,
      doctor.slotDurationMinutes
    );
    const appointments = await Appointment.find({
      doctorId: doctor._id,
      appointmentDate: date,
      status: "booked",
    }).select("slotTime");

    const bookedTimes = new Set(appointments.map((item) => item.slotTime));

    res.status(200).json({
      date,
      slotDurationMinutes: doctor.slotDurationMinutes,
      slots: slots.map((time) => ({
        time,
        isBooked: bookedTimes.has(time),
      })),
    });
  } catch (error) {
    next(error);
  }
};

const getMyProfile = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id })
      .populate("userId", "name email phone")
      .populate("clinicId", "name city address");
    if (!doctor) throw new ApiError(404, "Doctor profile not found");
    res.status(200).json({ success: true, doctor });
  } catch (error) {
    next(error);
  }
};

const updateSchedule = async (req, res, next) => {
  try {
    const allowedFields = [
      "slotDurationMinutes",
      "workingDays",
      "startTime",
      "endTime",
      "isAvailable",
      "bio",
      "consultationFee",
    ];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const doctor = await Doctor.findOneAndUpdate(
      { userId: req.user._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!doctor) throw new ApiError(404, "Doctor profile not found");
    res.status(200).json({ success: true, doctor });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listDoctors,
  getDoctorSlots,
  getMyProfile,
  updateSchedule,
};
