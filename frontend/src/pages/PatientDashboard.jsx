import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ClipboardList, Clock3, HeartPulse, History, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { fileUrl } from "../api/urls";
import { Button, DashboardLayout, EmptyState, Notice, SectionTitle, Spinner, StatusBadge } from "../components/UI";

const links = [
  { to: "/patient", label: "My appointments", icon: CalendarDays },
];

const appointmentTime = (appointment) => new Date(`${appointment.appointmentDate}T${appointment.slotTime}:00`);

function AppointmentCard({ appointment, onCancel }) {
  const doctor = appointment.doctorId;
  const date = new Date(`${appointment.appointmentDate}T00:00:00`);
  const time = appointmentTime(appointment);
  return (
    <article className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-[1fr_auto] md:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-heading text-base font-bold text-slate-900">{doctor?.userId?.name || "Your doctor"}</h3>
          <StatusBadge status={appointment.status} />
        </div>
        <p className="mt-1 text-sm text-slate-600">{doctor?.specialization || "Consultation"} · {appointment.clinicId?.name || doctor?.clinicId?.name}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-teal-700" />{date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-teal-700" />{time.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
        </div>
        {appointment.reason && <p className="mt-3 text-sm text-slate-500">{appointment.reason}</p>}
        {appointment.prescriptionFile && <a className="mt-3 inline-flex text-sm font-semibold text-teal-800 underline decoration-teal-300 underline-offset-4 hover:text-teal-900" href={fileUrl(appointment.prescriptionFile)} target="_blank" rel="noreferrer">View prescription</a>}
      </div>
      {appointment.status === "booked" && (
        <Button type="button" variant="secondary" onClick={() => onCancel(appointment._id)} className="w-full text-rose-700 hover:bg-rose-50 hover:text-rose-800 md:w-auto">
          <XCircle className="h-4 w-4" /> Cancel booking
        </Button>
      )}
    </article>
  );
}

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const loadAppointments = useCallback(async () => {
    try {
      const { data } = await api.get("/appointments/my");
      setAppointments(data.appointments || []);
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Appointments could not be loaded." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  const [now] = useState(() => new Date());
  const upcoming = useMemo(() => appointments.filter((item) => item.status === "booked" && appointmentTime(item) >= now), [appointments, now]);
  const past = useMemo(() => appointments.filter((item) => item.status !== "booked" || appointmentTime(item) < now), [appointments, now]);

  const cancel = async (id) => {
    setNotice(null);
    try {
      await api.patch(`/appointments/${id}/cancel`);
      setNotice({ type: "success", message: "Your appointment was cancelled." });
      await loadAppointments();
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "We couldn't cancel that appointment." });
    }
  };

  return (
    <DashboardLayout title="Patient portal" subtitle="Your care at a glance" links={links}>
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-teal-800 to-teal-700 p-6 text-white md:p-8">
        <p className="text-sm font-medium text-teal-100">Your health, your schedule</p>
        <h1 className="mt-2 font-heading text-2xl font-bold md:text-3xl">Welcome to your care hub</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80">Keep track of upcoming visits, revisit care notes, and find your next appointment in a few clicks.</p>
        <Link to="/#doctors" className="mt-5 inline-flex"><Button variant="secondary"><HeartPulse className="h-4 w-4 text-teal-700" /> Find a doctor</Button></Link>
      </div>
      {notice && <div className="mb-5"><Notice notice={notice} onDismiss={() => setNotice(null)} /></div>}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Upcoming visits</span><CalendarDays className="h-5 w-5 text-teal-700" /></div><p className="mt-3 font-heading text-3xl font-bold text-slate-900">{upcoming.length}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Past appointments</span><History className="h-5 w-5 text-slate-500" /></div><p className="mt-3 font-heading text-3xl font-bold text-slate-900">{past.length}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Your care records</span><ClipboardList className="h-5 w-5 text-teal-700" /></div><p className="mt-3 font-heading text-3xl font-bold text-slate-900">{appointments.filter((item) => item.prescriptionFile).length}</p></div>
      </div>

      <section className="mb-9">
        <SectionTitle eyebrow="Coming up" title="Upcoming appointments" />
        {loading ? <Spinner label="Loading your appointments" /> : upcoming.length ? <div className="space-y-3">{upcoming.map((item) => <AppointmentCard key={item._id} appointment={item} onCancel={cancel} />)}</div> : <EmptyState title="Nothing on your calendar" description="Browse local doctors and choose an appointment time that works for you." action={<Link to="/#doctors"><Button>Find a doctor</Button></Link>} />}
      </section>
      <section>
        <SectionTitle eyebrow="Your history" title="Past appointments" />
        {loading ? <Spinner label="Loading your history" /> : past.length ? <div className="space-y-3">{past.map((item) => <AppointmentCard key={item._id} appointment={item} onCancel={cancel} />)}</div> : <EmptyState title="Your care history will appear here" description="Completed or cancelled appointments will be easy to find here." />}
      </section>
    </DashboardLayout>
  );
}
