# MediBook Backend

MediBook is a multi-clinic doctor appointment booking API. It supports clinic approval, doctor schedules, appointment booking, prescription uploads, and clinic appointment exports.

## Technology stack

- Node.js and Express.js for the REST API
- MongoDB Atlas with Mongoose for application data
- SQLite3 for specialization and clinic service reference data
- JWT for authentication and role-based authorization
- bcryptjs for password hashing
- Multer for prescription uploads
- Node.js streams for downloadable appointment CSV exports

## Folder structure

```text
backend/
├── config/          # Environment, MongoDB, and SQLite setup
├── controllers/     # Auth, admin, clinic, doctor, and appointment logic
├── middleware/      # Authentication, authorization, errors, and uploads
├── models/          # Mongoose schemas
├── routes/          # Express route groups
├── utils/           # Token, slot generation, and API error helpers
├── uploads/         # Uploaded prescription files
├── data/            # SQLite database file
├── app.js           # Express app and route mounting
├── server.js        # Database initialization and HTTP server startup
├── seed.js          # Demo data setup
└── MediBook.postman_collection.json
```

## Quick setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create `.env` from the template:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure `.env` with your MongoDB Atlas connection string and a private JWT secret:

   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
   JWT_SECRET=<your-long-random-secret>
   JWT_EXPIRES_IN=7d
   SQLITE_DB_PATH=./data/medibook.sqlite
   ```

   Ensure your Atlas network access and database user are configured for the connection.

4. Seed the demo accounts, clinics, doctors, appointments, and clinic services:

   ```powershell
   npm run seed
   ```

5. Start the development server:

   ```powershell
   npm run dev
   ```

The API is available at `http://localhost:5000/api`. The health check is `GET /api/health`. Import `MediBook.postman_collection.json` into Postman to try the endpoints; run the Login request to save its JWT to the collection's `token` variable.

## Seeded demo accounts

Run `npm run seed` to create or refresh the demo data. It seeds 90 approved hospitals across 22 cities, 450 doctors, and 360 clinic services, with doctor portraits and hospital photography. Cities include Hyderabad, Secunderabad, Kurnool, Bengaluru, Mumbai, Delhi, Chennai, Pune, Kolkata, Kochi, Ahmedabad, Jaipur, Visakhapatnam (Vizag), Vijayawada, Warangal, Nagpur, Lucknow, Indore, Bhopal, Chandigarh, Coimbatore, and Surat. Additional clinic-admin accounts use `Clinic@123`, and doctor accounts use `Doctor@123`; the seed command prints each generated login. These credentials are for local development and should not be used in a deployed environment.

| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@medibook.com` | `Admin@123` |
| Clinic Admin | `apollo.admin@medibook.com` | `Clinic@123` |
| Clinic Admin | `care.admin@medibook.com` | `Clinic@123` |
| Doctor | `dr.sharma@medibook.com` | `Doctor@123` |
| Doctor | `dr.reddy@medibook.com` | `Doctor@123` |
| Doctor | `dr.patel@medibook.com` | `Doctor@123` |
| Patient | `patient1@medibook.com` | `Patient@123` |
| Patient | `patient2@medibook.com` | `Patient@123` |

## API reference

All paths below are relative to `/api`. Protected routes require `Authorization: Bearer <token>` and the role noted.

### Public

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API health check |
| GET | `/clinics` | List approved clinics; optional `city` and `search` filters |
| GET | `/clinics/specializations` | List SQLite specializations |
| GET | `/clinics/:id` | Get approved clinic, doctors, and services |
| GET | `/doctors` | List available doctors; optional `clinicId`, `specialization`, and `city` filters |
| GET | `/doctors/:id/slots?date=YYYY-MM-DD` | List slots and booking status |

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a patient |
| POST | `/auth/register-clinic` | Register a clinic admin and pending clinic |
| POST | `/auth/login` | Log in and receive a JWT |
| GET | `/auth/me` | Get the authenticated user's profile |

### Super Admin

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/clinics` | List clinics; optional `status` filter |
| PATCH | `/admin/clinics/:id/approve` | Approve a clinic |
| PATCH | `/admin/clinics/:id/reject` | Reject a clinic with `rejectionReason` |
| GET | `/admin/stats` | Get platform counts |

### Clinic Admin

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/clinics/my/profile` | Get own clinic profile |
| PUT | `/clinics/my/profile` | Update own clinic details |
| POST | `/clinics/my/services` | Add a service |
| DELETE | `/clinics/my/services/:serviceId` | Remove own clinic service |
| POST | `/clinics/my/doctors` | Create a doctor account and profile |
| GET | `/clinics/my/doctors` | List own clinic doctors |
| GET | `/appointments/clinic` | List clinic appointments; optional `date` and `status` |
| GET | `/appointments/clinic/export` | Download appointments as CSV; optional `date` and `status` |

### Doctor

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/doctors/me/profile` | Get own doctor profile |
| PUT | `/doctors/me/schedule` | Update schedule, availability, bio, or fee |
| GET | `/appointments/doctor` | List own appointments; optional `date` and `status` |
| PATCH | `/appointments/:id/status` | Mark an appointment `completed` or `no_show` |
| POST | `/appointments/:id/prescription` | Upload a `prescription` file (PDF, JPG, JPEG, or PNG; max 5 MB) |

### Patient

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/appointments` | Book an appointment |
| GET | `/appointments/my` | List own appointments |
| PATCH | `/appointments/:id/cancel` | Cancel own booked appointment |
