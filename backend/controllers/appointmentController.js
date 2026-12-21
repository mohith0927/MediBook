const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const ApiError = require("../utils/ApiError");
const generateSlots = require("../utils/slotGenerator");

const removeUploadedFile = async (filePath) => {
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Could not remove uploaded prescription:", error.message);
    }
  }
};

const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, appointmentDate, slotTime, reason } = req.body;

    if (!doctorId || !appointmentDate || !slotTime) {
      throw new ApiError(400, "Doctor, date, and slot time are required");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      throw new ApiError(400, "appointmentDate must use YYYY-MM-DD format");
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) throw new ApiError(404, "Doctor not found");
    if (!doctor.isAvailable) throw new ApiError(400, "Doctor is not available");

    const validSlots = generateSlots(
      doctor.startTime,
      doctor.endTime,
      doctor.slotDurationMinutes
    );
    if (!validSlots.includes(slotTime)) {
      throw new ApiError(400, "The selected slot time is not available");
    }

    try {
      const appointment = await Appointment.create({
        patientId: req.user._id,
        doctorId: doctor._id,
        clinicId: doctor.clinicId,
        appointmentDate,
        slotTime,
        reason: reason || "",
        status: "booked",
      });

      res.status(201).json({ success: true, appointment });
    } catch (error) {
      if (error.code === 11000) {
        return next(new ApiError(409, "This appointment slot is already booked"));
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user._id })
      .populate("doctorId")
      .populate({
        path: "doctorId",
        populate: { path: "userId", select: "name" },
      })
      .populate("clinicId", "name");

    res.status(200).json({ success: true, appointments });
  } catch (error) {
    next(error);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) throw new ApiError(404, "Doctor profile not found");

    const filter = { doctorId: doctor._id };
    if (req.query.date) filter.appointmentDate = req.query.date;
    if (req.query.status) filter.status = req.query.status;

    const appointments = await Appointment.find(filter)
      .populate("patientId", "name email phone");

    res.status(200).json({ success: true, appointments });
  } catch (error) {
    next(error);
  }
};

const getClinicAppointments = async (req, res, next) => {
  try {
    if (!req.user.clinicId) throw new ApiError(404, "Clinic profile not found");

    const filter = { clinicId: req.user.clinicId };
    if (req.query.date) filter.appointmentDate = req.query.date;
    if (req.query.status) filter.status = req.query.status;

    const appointments = await Appointment.find(filter)
      .populate("patientId", "name email phone")
      .populate({
        path: "doctorId",
        populate: { path: "userId", select: "name" },
      });

    res.status(200).json({ success: true, appointments });
  } catch (error) {
    next(error);
  }
};

const exportClinicAppointments = async (req, res, next) => {
  try {
    if (!req.user.clinicId) throw new ApiError(404, "Clinic profile not found");

    const filter = { clinicId: req.user.clinicId };
    if (req.query.date) filter.appointmentDate = req.query.date;
    if (req.query.status) filter.status = req.query.status;

    const appointmentCursor = Appointment.find(filter)
      .populate("patientId", "name")
      .populate({
        path: "doctorId",
        populate: { path: "userId", select: "name" },
      })
      .lean()
      .cursor();

    const escapeCsv = (value) => {
      const text = value == null ? "" : String(value);
      return `"${text.replace(/"/g, '""')}"`;
    };
    const csvStream = Readable.from(
      (async function* () {
        yield "appointmentDate,slotTime,status,patientName,doctorName,reason,notes\r\n";

        for await (const appointment of appointmentCursor) {
          yield [
            appointment.appointmentDate,
            appointment.slotTime,
            appointment.status,
            appointment.patientId && appointment.patientId.name,
            appointment.doctorId &&
              appointment.doctorId.userId &&
              appointment.doctorId.userId.name,
            appointment.reason,
            appointment.notes,
          ]
            .map(escapeCsv)
            .join(",") + "\r\n";
        }
      })()
    );

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="appointments.csv"');
    csvStream.on("error", (error) => {
      if (res.headersSent) {
        res.destroy(error);
      } else {
        next(error);
      }
    });
    csvStream.pipe(res);
  } catch (error) {
    next(error);
  }
};

const uploadPrescription = async (req, res, next) => {
  try {
    if (!req.file) throw new ApiError(400, "Prescription file is required");

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      throw new ApiError(404, "Appointment not found");
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor || appointment.doctorId.toString() !== doctor._id.toString()) {
      throw new ApiError(403, "You cannot upload a prescription for this appointment");
    }

    appointment.prescriptionFile = `/uploads/prescriptions/${path.basename(req.file.path)}`;
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (error) {
    if (req.file) {
      await removeUploadedFile(req.file.path);
    }
    next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    if (!["completed", "no_show"].includes(req.body.status)) {
      throw new ApiError(400, "Status must be completed or no_show");
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) throw new ApiError(404, "Appointment not found");

    if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor || appointment.doctorId.toString() !== doctor._id.toString()) {
        throw new ApiError(403, "You cannot update this appointment");
      }
    } else if (req.user.role === "clinic_admin") {
      if (!req.user.clinicId ||
          appointment.clinicId.toString() !== req.user.clinicId.toString()) {
        throw new ApiError(403, "You cannot update this appointment");
      }
    }

    appointment.status = req.body.status;
    if (req.body.notes !== undefined) appointment.notes = req.body.notes;
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (error) {
    next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) throw new ApiError(404, "Appointment not found");
    if (appointment.status !== "booked") {
      throw new ApiError(400, "Only booked appointments can be cancelled");
    }

    let ownsAppointment = false;

    if (req.user.role === "patient") {
      ownsAppointment =
        appointment.patientId.toString() === req.user._id.toString();
    } else if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      ownsAppointment =
        doctor && appointment.doctorId.toString() === doctor._id.toString();
    } else if (req.user.role === "clinic_admin") {
      ownsAppointment =
        req.user.clinicId &&
        appointment.clinicId.toString() === req.user.clinicId.toString();
    }

    if (!ownsAppointment) {
      throw new ApiError(403, "You cannot cancel this appointment");
    }

    appointment.status = "cancelled";
    appointment.cancelledBy = req.user._id;
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getClinicAppointments,
  exportClinicAppointments,
  uploadPrescription,
  updateAppointmentStatus,
  cancelAppointment,
};
