import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { useAuth } from "./context/useAuth";
import Navbar from "./components/Navbar";
import { Spinner } from "./components/UI";
import Home from "./pages/Home";
import AuthPage from "./pages/AuthPage";
import ClinicDetails from "./pages/ClinicDetails";
import BookAppointment from "./pages/BookAppointment";
import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import ClinicAdminDashboard from "./pages/ClinicAdminDashboard";
import AdminDashboard from "./pages/AdminDashboard";

const currentYear = new Date().getFullYear();

function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/clinics/:id" element={<ClinicDetails />} />
        <Route path="/doctors/:id/book" element={<RequireRole role="patient"><BookAppointment /></RequireRole>} />
        <Route path="/patient" element={<RequireRole role="patient"><PatientDashboard /></RequireRole>} />
        <Route path="/doctor" element={<RequireRole role="doctor"><DoctorDashboard /></RequireRole>} />
        <Route path="/clinic-admin" element={<RequireRole role="clinic_admin"><ClinicAdminDashboard /></RequireRole>} />
        <Route path="/admin" element={<RequireRole role="super_admin"><AdminDashboard /></RequireRole>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>© {currentYear} MediBook. Thoughtful care, closer to home.</span>
          <span>For emergencies, contact your local emergency services.</span>
        </div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
