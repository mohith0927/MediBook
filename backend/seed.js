const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectMongoDB = require("./config/mongodb");
const initializeSQLite = require("./config/sqlite");
const { sqliteDbPath } = require("./config/environment");
const User = require("./models/User");
const Clinic = require("./models/Clinic");
const Doctor = require("./models/Doctor");
const Appointment = require("./models/Appointment");

const demoUsers = [
  { name: "MediBook Super Admin", email: "admin@medibook.com", password: "Admin@123", role: "super_admin" },
  { name: "Apollo Clinic Admin", email: "apollo.admin@medibook.com", password: "Clinic@123", role: "clinic_admin" },
  { name: "Care Plus Clinic Admin", email: "care.admin@medibook.com", password: "Clinic@123", role: "clinic_admin" },
  { name: "Dr. Sharma", email: "dr.sharma@medibook.com", password: "Doctor@123", role: "doctor" },
  { name: "Dr. Reddy", email: "dr.reddy@medibook.com", password: "Doctor@123", role: "doctor" },
  { name: "Dr. Patel", email: "dr.patel@medibook.com", password: "Doctor@123", role: "doctor" },
  { name: "Patient One", email: "patient1@medibook.com", password: "Patient@123", role: "patient" },
  { name: "Patient Two", email: "patient2@medibook.com", password: "Patient@123", role: "patient" },
];

const cities = [
  { name: "Hyderabad", prefix: "040", areas: ["Jubilee Hills", "Banjara Hills", "Gachibowli", "HITEC City", "Secunderabad"], hospitals: ["Apollo Spectra Hospital", "Yashoda Hospitals", "KIMS Hospitals", "CARE Hospitals", "Continental Hospitals"] },
  { name: "Secunderabad", prefix: "040", areas: ["S P Road", "Begumpet", "Marredpally", "Tarnaka"], hospitals: ["Yashoda Multi-Speciality Hospital", "KIMS Hospitals", "Apollo Hospitals", "CARE Hospitals"] },
  { name: "Kurnool", prefix: "08518", areas: ["Bellary Road", "Budhawarpet", "Nandyal Road", "Kallur"], hospitals: ["KIMS Care Center", "Medicover Hospital", "Asha Hospital", "City Multi-Speciality Hospital"] },
  { name: "Bengaluru", prefix: "080", areas: ["Old Airport Road", "Whitefield", "Jayanagar", "Hebbal"], hospitals: ["Manipal Hospital", "Narayana Health", "Fortis Hospital", "Aster CMI Hospital"] },
  { name: "Mumbai", prefix: "022", areas: ["Andheri West", "Bandra", "Powai", "Mulund", "Parel"], hospitals: ["Kokilaben Dhirubhai Ambani Hospital", "Lilavati Hospital", "Fortis Hospital", "Nanavati Max Hospital", "Breach Candy Hospital"] },
  { name: "Delhi", prefix: "011", areas: ["Saket", "Dwarka", "Vasant Kunj", "Rohini"], hospitals: ["Max Super Speciality Hospital", "Fortis Hospital", "Apollo Hospitals", "BLK-Max Super Speciality Hospital"] },
  { name: "Chennai", prefix: "044", areas: ["Adyar", "Greams Road", "OMR", "Manapakkam"], hospitals: ["MIOT International", "Apollo Hospitals", "MGM Healthcare", "Fortis Malar Hospital"] },
  { name: "Pune", prefix: "020", areas: ["Sassoon Road", "Aundh", "Kothrud", "Wakad"], hospitals: ["Ruby Hall Clinic", "Sahyadri Hospitals", "Manipal Hospital", "Jehangir Hospital"] },
  { name: "Kolkata", prefix: "033", areas: ["Salt Lake", "Park Circus", "Mukundapur", "New Town"], hospitals: ["Apollo Multispeciality Hospital", "Fortis Hospital", "AMRI Hospitals", "Manipal Hospital"] },
  { name: "Kochi", prefix: "0484", areas: ["Cheranalloor", "Edappally", "Kakkanad", "Palarivattom"], hospitals: ["Aster Medcity", "Amrita Hospital", "Lakeshore Hospital", "Renai Medicity"] },
  { name: "Ahmedabad", prefix: "079", areas: ["Thaltej", "Navrangpura", "Bodakdev", "Satellite"], hospitals: ["Zydus Hospitals", "Apollo Hospitals", "Sterling Hospitals", "Shalby Multi-Speciality Hospital"] },
  { name: "Jaipur", prefix: "0141", areas: ["Malviya Nagar", "Mansarovar", "C-Scheme", "Vaishali Nagar"], hospitals: ["Fortis Escorts Hospital", "Manipal Hospital", "Narayana Multispeciality Hospital", "Eternal Hospital"] },
  { name: "Visakhapatnam", prefix: "0891", areas: ["Ram Nagar", "MVP Colony", "Seethammadhara", "Madhurawada"], hospitals: ["Apollo Hospitals", "CARE Hospitals", "Medicover Hospitals", "SevenHills Hospital"] },
  { name: "Vijayawada", prefix: "0866", areas: ["Tadepalli", "Benz Circle", "Governorpet", "Kanuru"], hospitals: ["Manipal Hospital", "Andhra Hospitals", "Aayush Hospitals", "Ramesh Hospitals"] },
  { name: "Warangal", prefix: "0870", areas: ["Hanamkonda", "Mulugu Road", "Kakatiya Colony", "Kazipet"], hospitals: ["Kakatiya Care Hospital", "Medicover Hospital", "Amrutha Hospital", "Rohini Super Speciality Hospital"] },
  { name: "Nagpur", prefix: "0712", areas: ["Shankar Nagar", "Medical Square", "Dhantoli", "Manish Nagar"], hospitals: ["Wockhardt Hospital", "Sahyadri Super Speciality Hospital", "KIMS-Kingsway Hospitals", "Alexis Multispeciality Hospital"] },
  { name: "Lucknow", prefix: "0522", areas: ["Gomti Nagar", "Hazratganj", "Aliganj", "Indira Nagar"], hospitals: ["Medanta Hospital", "Apollo Medics Super Speciality Hospital", "Max Super Speciality Hospital", "Sahara Hospital"] },
  { name: "Indore", prefix: "0731", areas: ["Vijay Nagar", "AB Road", "New Palasia", "Rau"], hospitals: ["Bombay Hospital", "CHL Hospitals", "Medanta Hospital", "Care CHL Hospital"] },
  { name: "Bhopal", prefix: "0755", areas: ["Arera Hills", "MP Nagar", "Kolar Road", "Bawadia Kalan"], hospitals: ["Bansal Hospital", "Apollo Sage Hospital", "Chirayu Medical College Hospital", "Narmada Hospital"] },
  { name: "Chandigarh", prefix: "0172", areas: ["Sector 17", "Sector 22", "Sector 34", "Sector 44"], hospitals: ["Fortis Hospital Mohali", "Max Super Speciality Hospital", "Mayo Hospital", "Healing Hospital"] },
  { name: "Coimbatore", prefix: "0422", areas: ["RS Puram", "Peelamedu", "Ramanathapuram", "Avinashi Road"], hospitals: ["Kovai Medical Center and Hospital", "Ganga Hospital", "PSG Hospitals", "Royal Care Super Speciality Hospital"] },
  { name: "Surat", prefix: "0261", areas: ["Athwa", "Adajan", "Vesu", "Ring Road"], hospitals: ["Kiran Multi Super Speciality Hospital", "Sunshine Global Hospital", "Apple Hospital", "Mahavir Hospital"] },
];

const specializations = [
  "Cardiology",
  "Dermatology",
  "Orthopedics",
  "Pediatrics",
  "Neurology",
  "General Medicine",
  "Gynecology",
  "ENT",
  "Ophthalmology",
  "Psychiatry",
  "Dentistry",
  "Gastroenterology",
];

const serviceCatalog = [
  "General Consultation",
  "Cardiology",
  "Dermatology",
  "Orthopedics",
  "Pediatrics",
  "Neurology",
  "Women's Health",
  "ENT",
  "Eye Care",
  "Mental Wellness",
  "Dental Care",
  "Gastroenterology",
  "Laboratory Tests",
  "Diagnostic Imaging",
  "Preventive Health Check",
  "Physiotherapy",
];

const maleFirstNames = [
  "Aarav", "Akhil", "Arjun", "Dev", "Farhan", "Ishaan", "Kiran", "Nikhil",
  "Pranav", "Rahul", "Rohan", "Sanjay", "Vikram", "Aditya", "Harish",
];
const femaleFirstNames = [
  "Aditi", "Ananya", "Asha", "Diya", "Ira", "Kavya", "Lakshmi", "Meera",
  "Neha", "Priya", "Saanvi", "Shreya", "Zoya", "Amrita", "Ishita",
];
const lastNames = [
  "Bhat", "Chatterjee", "Deshmukh", "Iyer", "Kapoor", "Khanna", "Kulkarni",
  "Menon", "Mehta", "Mukherjee", "Nair", "Patel", "Rao", "Reddy", "Saxena",
  "Shah", "Sharma", "Singh", "Srinivasan", "Varma", "Verma", "Banerjee",
  "Joshi", "Khan", "Pillai", "Prasad", "Rathore", "Sen", "Thomas", "Tripathi",
];
const qualifications = [
  "MBBS, MD", "MBBS, MS", "MBBS, DNB", "MBBS, MD, DNB", "MBBS, MS, Fellowship",
  "MBBS, MD, Fellowship",
];
const experienceYears = [3, 5, 7, 9, 12, 15, 18, 21, 24, 26];
const consultationFees = [400, 500, 600, 700, 800, 900, 1000, 1200, 1400, 1600, 1800];
const slotDurations = [20, 30, 30, 40, 45, 60];
const schedules = [
  { workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], startTime: "09:00", endTime: "17:00" },
  { workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], startTime: "08:30", endTime: "16:30" },
  { workingDays: ["Monday", "Wednesday", "Friday", "Saturday"], startTime: "10:00", endTime: "18:00" },
  { workingDays: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], startTime: "09:30", endTime: "17:30" },
];

const hospitalPhotoIds = [
  "photo-1519494026892-80bbd2d6fd0d",
  "photo-1538108149393-fbbd81895907",
  "photo-1516549655169-df83a0774514",
  "photo-1511174511562-5f7f18b874f8",
  "photo-1587351021759-3e566b6af7cc",
  "photo-1579684385127-1ef15d508118",
  "photo-1586773860418-d37222d8fce3",
  "photo-1519494080410-f9aa76cb4283",
  "photo-1596541223130-5d31a73fb6c6",
  "photo-1631815588090-d4bfec5b1ccb",
  "photo-1551076805-e1869033e561",
  "photo-1622253692010-333f2da6031d",
  "photo-1603398938378-e54eab446dde",
  "photo-1576091160399-112ba8d25d1d",
  "photo-1576091160550-2173dba999ef",
  "photo-1584982751601-97dcc096659c",
  "photo-1584515933487-779824d29309",
  "photo-1579684453423-f84349ef60b0",
  "photo-1612531386530-97286d97c2d2",
  "photo-1551601651-2a8555f1a136",
  "photo-1615461066841-6116e61058f4",
  "photo-1579684385127-1ef15d508118",
];

const doctorPortraitPool = {
  male: [5452293, 5327921, 5327656, 5452208],
  female: [5327585, 5452201, 5214958, 4173251, 8376277],
};

const coreDoctorProfiles = {
  "dr.sharma@medibook.com": {
    name: "Dr. Sharma",
    gender: "male",
    specialization: "Cardiology",
    qualification: "MBBS, MD Cardiology",
    experienceYears: 12,
    consultationFee: 800,
  },
  "dr.reddy@medibook.com": {
    name: "Dr. Reddy",
    gender: "male",
    specialization: "General Medicine",
    qualification: "MBBS, MD General Medicine",
    experienceYears: 8,
    consultationFee: 600,
  },
  "dr.patel@medibook.com": {
    name: "Dr. Patel",
    gender: "male",
    specialization: "Pediatrics",
    qualification: "MBBS, MD Pediatrics",
    experienceYears: 10,
    consultationFee: 700,
  },
};

const safeSlug = (value) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const photoUrl = (photoId, width, uniqueKey) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&crop=entropy&w=${width}&q=85&sig=${uniqueKey}`;

const doctorPortraitUrl = (gender, index) => {
  const photos = doctorPortraitPool[gender];
  const photoId = photos[index % photos.length];
  return `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&fit=crop&crop=faces`;
};

const addInBatches = async (Model, records, batchSize = 200) => {
  for (let index = 0; index < records.length; index += batchSize) {
    await Model.insertMany(records.slice(index, index + batchSize), { ordered: true });
  }
};

const openSqlite = () => {
  const resolvedPath = path.isAbsolute(sqliteDbPath)
    ? sqliteDbPath
    : path.resolve(__dirname, sqliteDbPath);
  return new sqlite3.Database(resolvedPath);
};

const runSql = (db, sql, parameters = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, parameters, function (error) {
      if (error) return reject(error);
      resolve(this);
    });
  });

const closeSqlite = (db) =>
  new Promise((resolve, reject) => {
    db.close((error) => (error ? reject(error) : resolve()));
  });

const createSeedRecords = () => {
  const userByEmail = new Map();
  const userRecords = demoUsers.map((user) => ({
    _id: new mongoose.Types.ObjectId(),
    ...user,
    clinicId: null,
  }));
  userRecords.forEach((user) => userByEmail.set(user.email, user));

  const clinicRecords = [];
  const doctorRecords = [];
  const serviceRecords = [];
  let doctorIndex = 0;
  let malePortraitIndex = 0;
  let femalePortraitIndex = 0;
  let clinicIndex = 0;

  const addUser = (user) => {
    const existing = userByEmail.get(user.email);
    if (existing) return existing;
    const record = { _id: new mongoose.Types.ObjectId(), clinicId: null, ...user };
    userByEmail.set(record.email, record);
    userRecords.push(record);
    return record;
  };

  cities.forEach((city, cityIndex) => {
    const hospitalCount = city.name === "Hyderabad" || city.name === "Mumbai" ? 5 : 4;
    city.hospitals.slice(0, hospitalCount).forEach((hospitalName, hospitalIndex) => {
      clinicIndex += 1;
      const isApolloDemoClinic = city.name === "Hyderabad" && hospitalIndex === 0;
      const isCareDemoClinic = city.name === "Secunderabad" && hospitalIndex === 0;
      const displayName = isApolloDemoClinic || isCareDemoClinic || hospitalName.toLowerCase().includes(city.name.toLowerCase())
        ? hospitalName
        : `${hospitalName} ${city.name}`;
      const clinicId = new mongoose.Types.ObjectId();
      const citySlug = safeSlug(city.name);
      const clinicEmail = isApolloDemoClinic
        ? "apollo.clinic@medibook.com"
        : isCareDemoClinic
          ? "careplus.clinic@medibook.com"
          : `clinic.${citySlug}.${hospitalIndex + 1}@medibook.com`;
      const ownerEmail = isApolloDemoClinic
        ? "apollo.admin@medibook.com"
        : isCareDemoClinic
          ? "care.admin@medibook.com"
          : `clinicadmin.${citySlug}.${hospitalIndex + 1}@medibook.com`;
      const owner = addUser({
        name: isApolloDemoClinic
          ? "Apollo Clinic Admin"
          : isCareDemoClinic
            ? "Care Plus Clinic Admin"
            : `${city.name} Clinic Admin ${hospitalIndex + 1}`,
        email: ownerEmail,
        password: "Clinic@123",
        role: "clinic_admin",
        phone: `+91${city.prefix}${String(4000000 + clinicIndex).slice(-7)}`,
      });
      owner.clinicId = clinicId;

      const clinicServices = Array.from({ length: 4 }, (_, serviceIndex) =>
        serviceCatalog[(clinicIndex * 3 + serviceIndex * 4) % serviceCatalog.length]
      );
      clinicRecords.push({
        _id: clinicId,
        name: displayName,
        address: `${10 + hospitalIndex * 7}, ${city.areas[hospitalIndex % city.areas.length]}, ${city.name}`,
        city: city.name,
        phone: `+91${city.prefix}${String(4100000 + clinicIndex).slice(-7)}`,
        email: clinicEmail,
        description: `${displayName} provides coordinated specialist consultations, diagnostics and follow-up care in ${city.name}.`,
        registrationNumber: `MB-${String(cityIndex + 1).padStart(2, "0")}-${hospitalIndex + 1}`,
        status: "approved",
        ownerId: owner._id,
        logoUrl: "",
        imageUrl: photoUrl(
          hospitalPhotoIds[(clinicIndex - 1) % hospitalPhotoIds.length],
          1200,
          `clinic-${citySlug}-${hospitalIndex + 1}`
        ),
      });
      serviceRecords.push(
        ...clinicServices.map((serviceName) => ({
          clinic_id: String(clinicId),
          service_name: serviceName,
        }))
      );

      for (let localDoctorIndex = 0; localDoctorIndex < 5; localDoctorIndex += 1) {
        const coreEmail = isApolloDemoClinic && localDoctorIndex === 0
          ? "dr.sharma@medibook.com"
          : isApolloDemoClinic && localDoctorIndex === 1
            ? "dr.reddy@medibook.com"
            : isCareDemoClinic && localDoctorIndex === 0
              ? "dr.patel@medibook.com"
              : null;
        const generatedEmail = `doctor.${citySlug}.${hospitalIndex + 1}.${localDoctorIndex + 1}@medibook.com`;
        const email = coreEmail || generatedEmail;
        const gender = coreDoctorProfiles[email]?.gender || (doctorIndex % 2 === 0 ? "male" : "female");
        const names = gender === "male" ? maleFirstNames : femaleFirstNames;
        const givenName = names[Math.floor(doctorIndex / 2) % names.length];
        const familyName = lastNames[
          (Math.floor(doctorIndex / 5) * 7 + localDoctorIndex * 3) % lastNames.length
        ];
        const profile = coreDoctorProfiles[email] || {
          name: `Dr. ${givenName} ${familyName}`,
          gender,
          specialization: specializations[(doctorIndex + cityIndex) % specializations.length],
          qualification: `${qualifications[doctorIndex % qualifications.length]} ${specializations[(doctorIndex + cityIndex) % specializations.length]}`,
          experienceYears: experienceYears[doctorIndex % experienceYears.length],
          consultationFee: consultationFees[doctorIndex % consultationFees.length],
        };
        const doctorUser = addUser({
          name: profile.name,
          email,
          password: "Doctor@123",
          role: "doctor",
          phone: `+91${city.prefix}${String(5000000 + doctorIndex + 1).slice(-7)}`,
        });
        doctorUser.clinicId = clinicId;
        const schedule = schedules[doctorIndex % schedules.length];
        const portraitIndex = profile.gender === "male"
          ? malePortraitIndex++
          : femalePortraitIndex++;

        doctorRecords.push({
          _id: new mongoose.Types.ObjectId(),
          userId: doctorUser._id,
          clinicId,
          specialization: profile.specialization,
          qualification: profile.qualification,
          avatarUrl: doctorPortraitUrl(profile.gender, portraitIndex),
          experienceYears: profile.experienceYears,
          consultationFee: profile.consultationFee,
          slotDurationMinutes: slotDurations[doctorIndex % slotDurations.length],
          workingDays: schedule.workingDays,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          bio: `Consultant ${profile.specialization.toLowerCase()} specialist with ${profile.experienceYears} years of clinical experience.`,
          isAvailable: true,
        });
        doctorIndex += 1;
      }
    });
  });

  return { userRecords, clinicRecords, doctorRecords, serviceRecords };
};

const removeOldDemoData = async (seededEmails) => {
  const oldUsers = await User.find({
    $or: [
      { email: { $in: seededEmails } },
      { email: /^[a-z0-9.-]+\.admin@medibook\.com$/i },
      { email: /^dr\.[a-z0-9.-]+@medibook\.com$/i },
      { email: /^clinicadmin\.[a-z0-9.-]+@medibook\.com$/i },
      { email: /^doctor\.[a-z0-9.-]+@medibook\.com$/i },
    ],
  }).select("_id");
  const oldUserIds = oldUsers.map((user) => user._id);
  const oldClinics = await Clinic.find({ ownerId: { $in: oldUserIds } }).select("_id");
  const oldClinicIds = oldClinics.map((clinic) => clinic._id);
  const oldDoctors = await Doctor.find({
    $or: [{ userId: { $in: oldUserIds } }, { clinicId: { $in: oldClinicIds } }],
  }).select("_id");
  const oldDoctorIds = oldDoctors.map((doctor) => doctor._id);

  await Appointment.deleteMany({
    $or: [
      { patientId: { $in: oldUserIds } },
      { doctorId: { $in: oldDoctorIds } },
      { clinicId: { $in: oldClinicIds } },
    ],
  });
  await Doctor.deleteMany({ _id: { $in: oldDoctorIds } });
  await Clinic.deleteMany({ _id: { $in: oldClinicIds } });
  await User.deleteMany({ _id: { $in: oldUserIds } });

  if (oldClinicIds.length) {
    const db = openSqlite();
    try {
      for (const clinicId of oldClinicIds) {
        await runSql(db, "DELETE FROM clinic_services WHERE clinic_id = ?", [
          String(clinicId),
        ]);
      }
    } finally {
      await closeSqlite(db);
    }
  }
};

const seedClinicReferenceData = async (serviceRecords) => {
  const db = openSqlite();
  try {
    await runSql(db, "BEGIN TRANSACTION");
    await runSql(db, "DELETE FROM specializations");

    for (const specialization of specializations) {
      await runSql(db, "INSERT INTO specializations (name) VALUES (?)", [
        specialization,
      ]);
    }
    for (const service of serviceRecords) {
      await runSql(
        db,
        "INSERT INTO clinic_services (clinic_id, service_name) VALUES (?, ?)",
        [service.clinic_id, service.service_name]
      );
    }
    await runSql(db, "COMMIT");
  } catch (error) {
    await runSql(db, "ROLLBACK");
    throw error;
  } finally {
    await closeSqlite(db);
  }
};

const dateOffset = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const seed = async () => {
  await connectMongoDB();
  await initializeSQLite();
  const { userRecords, clinicRecords, doctorRecords, serviceRecords } =
    createSeedRecords();
  const seededEmails = userRecords.map((user) => user.email);
  await removeOldDemoData(seededEmails);

  const passwordHashes = new Map();
  for (const password of new Set(userRecords.map((user) => user.password))) {
    passwordHashes.set(password, await bcrypt.hash(password, 10));
  }
  const hashedUsers = userRecords.map(({ password, ...user }) => ({
    ...user,
    password: passwordHashes.get(password),
  }));

  await addInBatches(User, hashedUsers, 250);
  await addInBatches(Clinic, clinicRecords, 100);
  await addInBatches(Doctor, doctorRecords, 250);

  const appointments = [
    {
      patientId: userRecords.find((user) => user.email === "patient1@medibook.com")._id,
      doctorId: doctorRecords[0]._id,
      clinicId: clinicRecords[0]._id,
      appointmentDate: dateOffset(2),
      slotTime: "09:00",
      status: "booked",
      reason: "Routine heart health consultation",
    },
    {
      patientId: userRecords.find((user) => user.email === "patient2@medibook.com")._id,
      doctorId: doctorRecords[1]._id,
      clinicId: clinicRecords[0]._id,
      appointmentDate: dateOffset(3),
      slotTime: "09:30",
      status: "booked",
      reason: "General health check",
    },
    {
      patientId: userRecords.find((user) => user.email === "patient1@medibook.com")._id,
      doctorId: doctorRecords[10]._id,
      clinicId: clinicRecords[2]._id,
      appointmentDate: dateOffset(-2),
      slotTime: "10:00",
      status: "completed",
      reason: "Follow-up consultation",
    },
  ];
  await Appointment.insertMany(appointments);
  await seedClinicReferenceData(serviceRecords);

  console.log(
    `MediBook demo data seeded: ${cities.length} cities, ${clinicRecords.length} hospitals, ${doctorRecords.length} doctors, ${serviceRecords.length} services.`
  );
  console.log("\nDemo login credentials:");
  userRecords.forEach((user) => console.log(`  ${user.role}: ${user.email} / ${user.password}`));
};

seed()
  .catch((error) => {
    console.error("Failed to seed MediBook demo data:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
