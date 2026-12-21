import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BadgeCheck, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { Button, Field, Notice } from "../components/UI";

const authPhoto = "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1600&q=90";

const destinationByRole = {
  patient: "/patient",
  doctor: "/doctor",
  clinic_admin: "/clinic-admin",
  super_admin: "/admin",
};

export default function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const [tab, setTab] = useState("patient");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const { login, register, registerClinic } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());

    try {
      let result;
      if (isLogin) {
        result = await login({ email: values.email, password: values.password });
      } else if (tab === "patient") {
        result = await register({
          name: values.name,
          email: values.email,
          password: values.password,
          phone: values.phone,
        });
      } else {
        result = await registerClinic({
          name: values.name,
          email: values.email,
          password: values.password,
          phone: values.phone,
          clinicName: values.clinicName,
          address: values.address,
          city: values.city,
          clinicPhone: values.clinicPhone,
          clinicEmail: values.clinicEmail,
          description: values.description,
          registrationNumber: values.registrationNumber,
        });
      }
      navigate(destinationByRole[result.user.role] || "/");
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "We couldn't complete that request. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-72px)] bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(520px,0.95fr)]">
      <section className="relative hidden min-h-[760px] overflow-hidden bg-slate-700 lg:block">
        <div className="absolute inset-0 photo-fallback">
          <img src={authPhoto} alt="Doctor speaking with a patient in a bright clinic" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-slate-900/10" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Link to="/" className="flex w-fit items-center gap-2.5 text-white">
            <span className="rounded-xl bg-white/15 p-2.5"><HeartPulse className="h-5 w-5" /></span>
            <span className="font-heading text-xl font-extrabold">MediBook</span>
          </Link>
          <div className="max-w-xl pb-6 text-white">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm"><ShieldCheck className="h-4 w-4 text-teal-200" /> Care starts with feeling heard</div>
            <h1 className="font-heading text-4xl font-bold leading-tight xl:text-5xl">Good care is personal. Finding it should be simple.</h1>
            <p className="mt-5 text-base leading-7 text-white/80">Meet trusted local doctors, discover welcoming clinics, and keep your care journey in one place.</p>
            <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="rounded-xl bg-white/15 p-2.5"><Stethoscope className="h-5 w-5 text-teal-100" /></div>
              <div><p className="text-sm font-semibold">Your health, with you at every step</p><p className="mt-1 text-xs text-white/70">Trusted clinics · Flexible appointments · Thoughtful care</p></div>
            </div>
          </div>
          <p className="text-xs text-white/60">Care made closer, by MediBook.</p>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-16">
        <div className="w-full max-w-[480px]">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 font-heading text-lg font-extrabold text-slate-900 lg:hidden"><HeartPulse className="h-5 w-5 text-teal-700" /> MediBook</Link>
          <div className="mb-7">
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-teal-700"><BadgeCheck className="h-4 w-4" /> Welcome to MediBook</p>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-slate-900">{isLogin ? "Welcome back" : "Create your account"}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{isLogin ? "Sign in to manage your appointments and care." : "Join a community making better care easier to find."}</p>
          </div>
          {!isLogin && (
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button type="button" onClick={() => setTab("patient")} className={`rounded-lg py-2.5 text-sm font-semibold transition ${tab === "patient" ? "bg-white text-teal-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>Patient</button>
              <button type="button" onClick={() => setTab("clinic")} className={`rounded-lg py-2.5 text-sm font-semibold transition ${tab === "clinic" ? "bg-white text-teal-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>Clinic partner</button>
            </div>
          )}
          {notice && <div className="mb-5"><Notice notice={notice} onDismiss={() => setNotice(null)} /></div>}
          <form onSubmit={submit} className="space-y-4">
            {!isLogin && <Field label="Your name" name="name" autoComplete="name" placeholder="Full name" required />}
            {!isLogin && <Field label="Phone number" name="phone" autoComplete="tel" placeholder="e.g. 9876543210" />}
            <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            <Field label="Password" name="password" type="password" autoComplete={isLogin ? "current-password" : "new-password"} placeholder="At least 6 characters" minLength={6} required />
            {!isLogin && tab === "clinic" && (
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <p className="text-sm font-semibold text-slate-900">Clinic details</p>
                <Field label="Clinic name" name="clinicName" placeholder="Your clinic name" required />
                <Field label="Address" name="address" placeholder="Street address" required />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="City" name="city" placeholder="City" required />
                  <Field label="Clinic phone" name="clinicPhone" placeholder="Phone" required />
                </div>
                <Field label="Clinic email" name="clinicEmail" type="email" placeholder="clinic@example.com" required />
                <Field label="Registration number" name="registrationNumber" placeholder="Optional" />
              </div>
            )}
            <Button type="submit" disabled={busy} className="mt-2 w-full py-3">
              {busy ? "Please wait…" : isLogin ? "Sign in" : tab === "clinic" ? "Submit clinic application" : "Create patient account"}
            </Button>
          </form>
          {!isLogin && tab === "clinic" && <p className="mt-3 text-center text-xs leading-5 text-slate-500">Clinic profiles are reviewed before appearing in public search.</p>}
          <p className="mt-7 text-center text-sm text-slate-500">
            {isLogin ? "New to MediBook?" : "Already have an account?"}{" "}
            <Link to={isLogin ? "/register" : "/login"} className="font-semibold text-teal-800 hover:text-teal-900">{isLogin ? "Create an account" : "Sign in"}</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
