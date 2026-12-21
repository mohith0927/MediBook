import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, Clock3, FileUp, Save, Stethoscope } from "lucide-react";
import api from "../api/axios";
import { Button, DashboardLayout, EmptyState, Field, Notice, SectionTitle, Spinner, StatusBadge, TextArea } from "../components/UI";

const links = [
  { to: "/doctor", label: "Appointments", icon: CalendarDays },
];

export default function DoctorDashboard() {
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [notes, setNotes] = useState({});
  const [schedule, setSchedule] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [profileResponse, appointmentResponse] = await Promise.all([
        api.get("/doctors/me/profile"),
        api.get("/appointments/doctor"),
      ]);
      const doctor = profileResponse.data.doctor;
      setProfile(doctor);
      setSchedule({
        slotDurationMinutes: doctor.slotDurationMinutes,
        workingDays: (doctor.workingDays || []).join(", "),
        startTime: doctor.startTime,
        endTime: doctor.endTime,
        isAvailable: doctor.isAvailable,
        bio: doctor.bio || "",
        consultationFee: doctor.consultationFee,
      });
      setAppointments(appointmentResponse.data.appointments || []);
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Doctor workspace could not be loaded." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const updateStatus = async (appointmentId, status) => {
    try {
      await api.patch(`/appointments/${appointmentId}/status`, { status, notes: notes[appointmentId] || "" });
      setNotice({ type: "success", message: `Appointment marked ${status.replace("_", " ")}.` });
      await loadData();
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Appointment status could not be updated." });
    }
  };

  const uploadPrescription = async (appointmentId, file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append("prescription", file);
    try {
      await api.post(`/appointments/${appointmentId}/prescription`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setNotice({ type: "success", message: "Prescription uploaded successfully." });
      await loadData();
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Prescription upload failed. Choose a PDF or image under 5 MB." });
    }
  };

  const saveSchedule = async (event) => {
    event.preventDefault();
    setSavingSchedule(true);
    try {
      const payload = {
        ...schedule,
        slotDurationMinutes: Number(schedule.slotDurationMinutes),
        consultationFee: Number(schedule.consultationFee),
        workingDays: schedule.workingDays.split(",").map((day) => day.trim()).filter(Boolean),
      };
      await api.put("/doctors/me/schedule", payload);
      setNotice({ type: "success", message: "Your schedule has been updated." });
      await loadData();
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Schedule could not be saved." });
    } finally {
      setSavingSchedule(false);
    }
  };

  const updateField = (event) => setSchedule((current) => ({ ...current, [event.target.name]: event.target.value }));

  return (
    <DashboardLayout title="Doctor portal" subtitle="Appointments & availability" links={links}>
      <SectionTitle eyebrow="Your workspace" title={profile?.userId?.name ? `Good day, ${profile.userId.name}` : "Doctor dashboard"} description="Manage patient visits, update your schedule, and keep clinical records together." />
      {notice && <div className="mb-5"><Notice notice={notice} onDismiss={() => setNotice(null)} /></div>}
      {loading ? <Spinner label="Loading doctor workspace" /> : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Appointments</p><p className="mt-2 font-heading text-3xl font-bold text-slate-900">{appointments.length}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Booked</p><p className="mt-2 font-heading text-3xl font-bold text-teal-800">{appointments.filter((item) => item.status === "booked").length}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Slot duration</p><p className="mt-2 inline-flex items-center gap-2 font-heading text-3xl font-bold text-slate-900">{profile?.slotDurationMinutes || 30}<span className="text-sm font-medium text-slate-500">min</span></p></div>
          </div>

          <section className="mb-8">
            <SectionTitle eyebrow="Patient care" title="Appointments" />
            {appointments.length ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Patient</th><th className="px-5 py-3">Date & time</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Clinical notes / actions</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {appointments.map((appointment) => (
                        <tr key={appointment._id} className="align-top">
                          <td className="px-5 py-4"><p className="font-semibold text-slate-900">{appointment.patientId?.name}</p><p className="mt-1 text-xs text-slate-500">{appointment.patientId?.email}</p><p className="mt-1 text-xs text-slate-500">{appointment.reason}</p></td>
                          <td className="px-5 py-4 whitespace-nowrap text-slate-700"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-teal-700" />{appointment.appointmentDate}</span><p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500"><Clock3 className="h-3.5 w-3.5" />{appointment.slotTime}</p></td>
                          <td className="px-5 py-4"><StatusBadge status={appointment.status} /></td>
                          <td className="min-w-[280px] px-5 py-4">
                            {appointment.status === "booked" ? (
                              <div className="space-y-2">
                                <TextArea rows={2} placeholder="Clinical notes" value={notes[appointment._id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [appointment._id]: event.target.value }))} />
                                <div className="flex flex-wrap gap-2">
                                  <Button type="button" className="px-3 py-2 text-xs" onClick={() => updateStatus(appointment._id, "completed")}><Check className="h-3.5 w-3.5" /> Complete</Button>
                                  <Button type="button" variant="secondary" className="px-3 py-2 text-xs" onClick={() => updateStatus(appointment._id, "no_show")}>No show</Button>
                                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><FileUp className="h-3.5 w-3.5" /> Prescription<input className="sr-only" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => uploadPrescription(appointment._id, event.target.files?.[0])} /></label>
                                </div>
                              </div>
                            ) : appointment.prescriptionFile ? <a href={`${(import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "")}${appointment.prescriptionFile}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-teal-800 underline">View prescription</a> : <span className="text-xs text-slate-400">No actions available</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : <EmptyState title="No appointments yet" description="Patient bookings will appear here, ready for you to review." icon={Stethoscope} />}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <SectionTitle eyebrow="Availability" title="Your schedule" description="Set your working hours and appointment slot length." />
            <form onSubmit={saveSchedule} className="grid gap-4 sm:grid-cols-2">
              <Field label="Slot duration (minutes)" type="number" min="10" max="120" name="slotDurationMinutes" value={schedule.slotDurationMinutes || ""} onChange={updateField} required />
              <Field label="Consultation fee (₹)" type="number" min="0" name="consultationFee" value={schedule.consultationFee ?? ""} onChange={updateField} required />
              <Field label="Start time" type="time" name="startTime" value={schedule.startTime || ""} onChange={updateField} required />
              <Field label="End time" type="time" name="endTime" value={schedule.endTime || ""} onChange={updateField} required />
              <Field label="Working days (comma-separated)" name="workingDays" value={schedule.workingDays || ""} onChange={updateField} placeholder="Monday, Tuesday, Wednesday" className="sm:col-span-2" />
              <label className="flex items-center gap-3 text-sm font-medium text-slate-700 sm:col-span-2"><input type="checkbox" checked={Boolean(schedule.isAvailable)} onChange={(event) => setSchedule((current) => ({ ...current, isAvailable: event.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700" /> Accepting new appointments</label>
              <TextArea label="Short bio" rows={3} name="bio" value={schedule.bio || ""} onChange={updateField} className="sm:col-span-2" />
              <div className="sm:col-span-2"><Button type="submit" disabled={savingSchedule}><Save className="h-4 w-4" />{savingSchedule ? "Saving…" : "Save schedule"}</Button></div>
            </form>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
