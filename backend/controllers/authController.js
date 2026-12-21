const User = require("../models/User");
const Clinic = require("../models/Clinic");
const ApiError = require("../utils/ApiError");
const generateToken = require("../utils/generateToken");

const safeUser = (user) => {
  const userData = user.toObject();
  delete userData.password;
  return userData;
};

const registerPatient = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      throw new ApiError(400, "Name, email, and password are required");
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: "patient",
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      token,
      user: safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const registerClinic = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      clinicName,
      address,
      city,
      clinicPhone,
      clinicEmail,
      description,
      registrationNumber,
    } = req.body;

    if (!name || !email || !password) {
      throw new ApiError(400, "Name, email, and password are required");
    }

    if (!clinicName || !address || !city || !clinicPhone || !clinicEmail) {
      throw new ApiError(
        400,
        "Clinic name, address, city, phone, and email are required"
      );
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: "clinic_admin",
    });

    try {
      const clinic = await Clinic.create({
        name: clinicName,
        address,
        city,
        phone: clinicPhone,
        email: clinicEmail,
        description,
        registrationNumber,
        status: "pending",
        ownerId: user._id,
      });

      user.clinicId = clinic._id;
      await user.save();

      const token = generateToken(user);

      res.status(201).json({
        success: true,
        token,
        user: safeUser(user),
        clinic,
      });
    } catch (error) {
      await User.findByIdAndDelete(user._id);
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new ApiError(400, "Email and password are required");
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      throw new ApiError(401, "Invalid email or password");
    }

    if (!user.isActive) {
      throw new ApiError(401, "Your account is inactive");
    }

    const passwordMatches = await user.comparePassword(password);

    if (!passwordMatches) {
      throw new ApiError(401, "Invalid email or password");
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      token,
      user: safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "clinicId",
      "name address city phone email status"
    );

    if (!user) {
      throw new ApiError(401, "User not found");
    }

    res.status(200).json({
      success: true,
      user: safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerPatient,
  registerClinic,
  login,
  getMe,
};
