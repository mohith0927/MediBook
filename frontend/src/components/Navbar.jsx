import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { HeartPulse, Menu, X, UserRound } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { Button } from "./UI";

const dashboardPath = {
  patient: "/patient",
  doctor: "/doctor",
  clinic_admin: "/clinic-admin",
  super_admin: "/admin",
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const dashboard = user ? dashboardPath[user.role] : null;

  const signOut = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b-2 border-slate-900 bg-white">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setMenuOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center bg-slate-950 text-white"><HeartPulse className="h-5 w-5" /></span>
          <span className="font-heading text-lg font-extrabold tracking-tight text-slate-950">Medi<span className="text-teal-800">Book</span></span>
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/" className={({ isActive }) => `border-b-2 py-2 text-sm font-bold transition ${isActive ? "border-teal-800 text-teal-900" : "border-transparent text-slate-600 hover:border-slate-400 hover:text-slate-950"}`}>Find care</NavLink>
          <a href="/#clinics" className="border-b-2 border-transparent py-2 text-sm font-bold text-slate-600 transition hover:border-slate-400 hover:text-slate-950">Hospitals</a>
          <a href="/#doctors" className="border-b-2 border-transparent py-2 text-sm font-bold text-slate-600 transition hover:border-slate-400 hover:text-slate-950">Doctors</a>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {dashboard && <Link to={dashboard} className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-teal-800"><UserRound className="h-4 w-4" /> Dashboard</Link>}
              <Button variant="secondary" onClick={signOut}>Sign out</Button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-teal-800">Log in</Link>
              <Link to="/register"><Button>Get started</Button></Link>
            </>
          )}
        </div>
        <button className="p-2 text-slate-900 md:hidden" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((current) => !current)}>
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {menuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2">
            <Link to="/" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Find care</Link>
            <a href="/#clinics" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Clinics</a>
            <a href="/#doctors" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Doctors</a>
            {user ? (
              <>
                {dashboard && <Link to={dashboard} onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">My dashboard</Link>}
                <Button variant="secondary" onClick={signOut} className="w-full">Sign out</Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link to="/login" onClick={() => setMenuOpen(false)}><Button variant="secondary" className="w-full">Log in</Button></Link>
                <Link to="/register" onClick={() => setMenuOpen(false)}><Button className="w-full">Get started</Button></Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
