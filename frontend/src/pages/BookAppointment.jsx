import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, CalendarDays, CheckCircle2, Clock3, MapPin, UserRound } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { Button, EmptyState, Field, Notice, Photo, SectionTitle, Spinner, TextArea } from "../components/UI";

const localDateString = (date) => {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
};
const today = localDateString(new Date());

export default function BookAppointment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState(() => localDateString(new Date(Date.now() + 86400000)));
  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    api.get("/doctors")
      .then(({ data }) => {
        const found = (data.doctors || []).find((item) => item._id === id);
        if (active) setDoctor(found || null);
      })
      .catch((error) => {
        if (active) setNotice({ type: "error", message: error.response?.data?.message || "Doctor details could not be loaded." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!doctor || !date) return undefined;
    let active = true;
    setSlotsLoading(true);
    setSelectedTime("");
    api.get(`/doctors/${id}/slots`, { params: { date } })
      .then(({ data }) => {
        if (active) setSlots(data.slots || []);
      })
      .catch((error) => {
        if (active) {
          setSlots([]);
          setNotice({ type: "error", message: error.response?.data?.message || "Available times could not be loaded." });
        }
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => { active = false; };
  }, [doctor, id, date]);

  const bookedCount = useMemo(() => slots.filter((slot) => slot.isBooked).length, [slots]);

  const submitBooking = async (event) => {
    event.preventDefault();
    if (!selectedTime) return;
    setBooking(true);
    setNotice(null);
    try {
      await api.post("/appointments", {
        doctorId: id,
        appointmentDate: date,
        slotTime: selectedTime,
        reason,
      });
      setNotice({ type: "success", message: `Appointment confirmed for ${date} at ${selectedTime}.` });
      setTimeout(() => navigate("/patient"), 900);
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "We couldn't book that appointment. Please choose another time." });
    } finally {
      setBooking(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-5xl px-4"><Spinner label="Loading doctor details" /></div>;
  if (!doctor) return <div className="mx-auto max-w-4xl px-4 py-16"><EmptyState title="Doctor not found" description="This doctor may no longer be accepting appointments." action={<Link to="/"><Button variant="secondary"><ArrowLeft className="h-4 w-4" /> Back to search</Button></Link>} /></div>;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 lg:py-12">
      <Link to={doctor.clinicId?._id ? `/clinics/${doctor.clinicId._id}` : "/"} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-teal-800"><ArrowLeft className="h-4 w-4" /> Back to clinic</Link>
      <SectionTitle eyebrow="Book your visit" title="Choose a time that works for you" description="Select a date and an available slot. Your appointment will be held once confirmed." />
      {notice && <div className="mb-5"><Notice notice={notice} onDismiss={() => setNotice(null)} /></div>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={submitBooking} className="space-y-6">
          <section className="border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Photo src={doctor.avatarUrl} alt={doctor.userId?.name || "Doctor"} fallbackLabel={doctor.userId?.name} imageClassName="object-top" className="h-24 w-24 rounded-xl border border-slate-200 bg-slate-100" />
              <div>
                <p className="inline-flex bg-teal-50 px-2 py-1 text-xs font-bold uppercase tracking-wide text-teal-900">{doctor.specialization}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  <h2 className="font-heading text-xl font-extrabold text-slate-950">{doctor.userId?.name || "MediBook Doctor"}</h2>
                  <span title="Verified doctor" className="inline-flex shrink-0 text-emerald-700"><BadgeCheck className="h-4 w-4" /><span className="sr-only">Verified</span></span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{doctor.qualification}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600"><MapPin className="h-3.5 w-3.5" /> {doctor.clinicId?.name} · {doctor.clinicId?.city}</p>
                <p className="mt-1 text-xs font-semibold text-slate-600">{doctor.experienceYears} years experience</p>
              </div>
              <div className="sm:ml-auto sm:text-right"><p className="text-xs text-slate-500">Consultation fee</p><p className="mt-1 font-heading text-xl font-bold text-slate-900">₹{doctor.consultationFee}</p></div>
            </div>
          </section>

          <section className="border border-slate-200 bg-white p-5 sm:p-7">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div><h2 className="font-heading text-lg font-bold text-slate-900">Select a date</h2><p className="mt-1 text-sm text-slate-500">Times shown in your local timezone.</p></div>
              <Field label="Appointment date" type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} className="sm:w-56" required />
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teal-700" /> Available</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Booked</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-teal-700" /> Selected</span>
            </div>
            {slotsLoading ? (
              <Spinner label="Checking availability" />
            ) : slots.length ? (
              <>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                  {slots.map((slot) => (
                    <button
                      type="button"
                      key={slot.time}
                      disabled={slot.isBooked}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${slot.isBooked ? "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through" : selectedTime === slot.time ? "border-teal-700 bg-teal-700 text-white shadow-sm" : "border-teal-100 bg-teal-50/60 text-teal-900 hover:border-teal-500 hover:bg-teal-50"}`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs text-slate-500">{bookedCount} of {slots.length} times already booked · {doctor.slotDurationMinutes}-minute visits</p>
              </>
            ) : (
              <div className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No appointment times are available for this date.</div>
            )}
          </section>

          <section className="border border-slate-200 bg-white p-5 sm:p-7">
            <TextArea label="What would you like help with? (optional)" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Share a brief reason for your visit." maxLength={500} />
            <Button type="submit" disabled={!selectedTime || booking} className="mt-5 w-full sm:w-auto">
              <CheckCircle2 className="h-4 w-4" /> {booking ? "Confirming…" : `Confirm ${selectedTime ? `at ${selectedTime}` : "appointment"}`}
            </Button>
          </section>
        </form>

        <aside className="h-fit border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="font-heading text-lg font-bold text-slate-900">Appointment summary</h2>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex gap-3"><UserRound className="h-4 w-4 text-teal-700" /><span className="text-slate-700">{doctor.userId?.name || "Doctor"} · {doctor.specialization}</span></div>
            <div className="flex gap-3"><CalendarDays className="h-4 w-4 text-teal-700" /><span className="text-slate-700">{date || "Choose a date"}</span></div>
            <div className="flex gap-3"><Clock3 className="h-4 w-4 text-teal-700" /><span className="text-slate-700">{selectedTime || "Choose a time"}</span></div>
            <div className="border-t border-slate-100 pt-4"><div className="flex justify-between font-semibold text-slate-900"><span>Consultation</span><span>₹{doctor.consultationFee}</span></div></div>
          </div>
          <p className="mt-5 rounded-xl bg-teal-50 p-3 text-xs leading-5 text-teal-900">Your appointment is confirmed after you select an available time and submit your booking.</p>
        </aside>
      </div>
    </main>
  );
}
