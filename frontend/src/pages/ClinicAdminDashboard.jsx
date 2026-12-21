import { useCallback, useEffect, useState } from "react";
import { Building2, CalendarDays, Download, Plus, Stethoscope, Trash2, UserPlus } from "lucide-react";
import api from "../api/axios";
import { Button, DashboardLayout, EmptyState, Field, Notice, SectionTitle, Spinner, StatusBadge, TextArea } from "../components/UI";

const links = [
  { to: "/clinic-admin", label: "Overview", icon: Building2 },
  { to: "/clinic-admin#profile", label: "Clinic profile", icon: Building2 },
  { to: "/clinic-admin#doctors", label: "Doctors", icon: Stethoscope },
  { to: "/clinic-admin#appointments", label: "Appointments", icon: CalendarDays },
];

const initialDoctor = {
  name: "", email: "", password: "", phone: "", specialization: "", qualification: "",
  experienceYears: 0, consultationFee: "", slotDurationMinutes: 30,
  workingDays: "Monday, Tuesday, Wednesday, Thursday, Friday",
  startTime: "09:00", endTime: "17:00", bio: "",
};

export default function ClinicAdminDashboard() {
  const [clinic, setClinic] = useState(null);
  const [profile, setProfile] = useState({});
  const [services, setServices] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [doctorModal, setDoctorModal] = useState(false);
  const [doctorForm, setDoctorForm] = useState(initialDoctor);
  const [newService, setNewService] = useState("");
  const [notice, setNotice] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [profileResponse, doctorResponse, appointmentResponse] = await Promise.all([
        api.get("/clinics/my/profile"),
        api.get("/clinics/my/doctors"),
        api.get("/appointments/clinic"),
      ]);
      const currentClinic = profileResponse.data.clinic;
      setClinic(currentClinic);
      setProfile({
        name: currentClinic.name || "",
        address: currentClinic.address || "",
        city: currentClinic.city || "",
        phone: currentClinic.phone || "",
        description: currentClinic.description || "",
        registrationNumber: currentClinic.registrationNumber || "",
      });
      setDoctors(doctorResponse.data.doctors || []);
      setAppointments(appointmentResponse.data.appointments || []);
      try {
        const clinicResponse = await api.get(`/clinics/${currentClinic._id}`);
        setServices(clinicResponse.data.services || []);
      } catch {
        // Pending clinics are not publicly visible; services created in this session remain available locally.
      }
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Clinic workspace could not be loaded." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const updateProfileField = (event) => setProfile((current) => ({ ...current, [event.target.name]: event.target.value }));
  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put("/clinics/my/profile", profile);
      setClinic(data.clinic);
      setNotice({ type: "success", message: "Clinic profile saved." });
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Clinic profile could not be saved." });
    } finally {
      setSavingProfile(false);
    }
  };

  const addService = async (event) => {
    event.preventDefault();
    const serviceName = newService.trim();
    if (!serviceName) return;
    try {
      const { data } = await api.post("/clinics/my/services", { service_name: serviceName });
      setServices((current) => [...current, data.service]);
      setNewService("");
      setNotice({ type: "success", message: `${serviceName} added to clinic services.` });
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Service could not be added." });
    }
  };

  const deleteService = async (serviceId) => {
    try {
      await api.delete(`/clinics/my/services/${serviceId}`);
      setServices((current) => current.filter((service) => String(service.id) !== String(serviceId)));
      setNotice({ type: "success", message: "Clinic service removed." });
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Service could not be removed." });
    }
  };

  const createDoctor = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...doctorForm,
        experienceYears: Number(doctorForm.experienceYears),
        consultationFee: Number(doctorForm.consultationFee),
        slotDurationMinutes: Number(doctorForm.slotDurationMinutes),
        workingDays: doctorForm.workingDays.split(",").map((day) => day.trim()).filter(Boolean),
      };
      await api.post("/clinics/my/doctors", payload);
      setDoctorForm(initialDoctor);
      setDoctorModal(false);
      setNotice({ type: "success", message: "Doctor profile created and linked to your clinic." });
      await loadData();
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Doctor could not be added." });
    }
  };

  const downloadCsv = async () => {
    try {
      const response = await api.get("/appointments/clinic/export", { responseType: "blob" });
      const blobUrl = URL.createObjectURL(new Blob([response.data], { type: "text/csv" }));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "appointments.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      setNotice({ type: "success", message: "Clinic appointments report downloaded." });
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "CSV report could not be downloaded." });
    }
  };

  return (
    <DashboardLayout title="Clinic workspace" subtitle={clinic?.name || "Clinic management"} links={links}>
      <SectionTitle eyebrow="Clinic operations" title={clinic?.name || "Your clinic"} description="Keep your clinic profile current, organize your care team, and stay on top of visits." action={<StatusBadge status={clinic?.status || "pending"} />} />
      {notice && <div className="mb-5"><Notice notice={notice} onDismiss={() => setNotice(null)} /></div>}
      {loading ? <Spinner label="Loading clinic workspace" /> : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Care team</p><p className="mt-2 font-heading text-3xl font-bold text-slate-900">{doctors.length}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Services</p><p className="mt-2 font-heading text-3xl font-bold text-slate-900">{services.length}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Appointments</p><p className="mt-2 font-heading text-3xl font-bold text-teal-800">{appointments.length}</p></div>
          </div>

          <section id="profile" className="mb-8 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <SectionTitle eyebrow="Clinic details" title="Profile" description="Your public listing uses these details. Approval status is managed by MediBook." />
            <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
              <Field label="Clinic name" name="name" value={profile.name || ""} onChange={updateProfileField} required />
              <Field label="Registration number" name="registrationNumber" value={profile.registrationNumber || ""} onChange={updateProfileField} />
              <Field label="Address" name="address" value={profile.address || ""} onChange={updateProfileField} required />
              <div className="grid grid-cols-2 gap-3">
                <Field label="City" name="city" value={profile.city || ""} onChange={updateProfileField} required />
                <Field label="Phone" name="phone" value={profile.phone || ""} onChange={updateProfileField} required />
              </div>
              <TextArea label="Description" name="description" rows={3} value={profile.description || ""} onChange={updateProfileField} className="sm:col-span-2" />
              <div className="sm:col-span-2"><Button type="submit" disabled={savingProfile}>{savingProfile ? "Saving…" : "Save profile"}</Button></div>
            </form>
          </section>

          <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <SectionTitle eyebrow="Clinic services" title="Services" description="Add and remove services offered at your clinic." />
            <form onSubmit={addService} className="mb-5 flex flex-col gap-2 sm:flex-row">
              <Field aria-label="Service name" placeholder="e.g. General Consultation" value={newService} onChange={(event) => setNewService(event.target.value)} className="flex-1" required />
              <Button type="submit"><Plus className="h-4 w-4" /> Add service</Button>
            </form>
            {services.length ? <div className="flex flex-wrap gap-2">{services.map((service) => <span key={service.id} className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-900">{service.service_name}<button type="button" onClick={() => deleteService(service.id)} aria-label={`Remove ${service.service_name}`} className="rounded-full p-0.5 text-teal-700 hover:bg-teal-100"><Trash2 className="h-3.5 w-3.5" /></button></span>)}</div> : <p className="text-sm text-slate-500">Services will appear here after you add them.</p>}
          </section>

          <section id="doctors" className="mb-8 scroll-mt-24">
            <SectionTitle eyebrow="Care team" title="Doctors" action={<Button onClick={() => setDoctorModal(true)}><UserPlus className="h-4 w-4" /> Add doctor</Button>} />
            {doctors.length ? <div className="grid gap-3 md:grid-cols-2">{doctors.map((doctor) => <div key={doctor._id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"><div><p className="font-semibold text-slate-900">{doctor.userId?.name}</p><p className="mt-1 text-sm text-slate-500">{doctor.specialization} · {doctor.qualification}</p></div><span className="text-sm font-semibold text-slate-700">₹{doctor.consultationFee}</span></div>)}</div> : <EmptyState title="Build your care team" description="Add doctor profiles to help patients find and book your clinic." action={<Button onClick={() => setDoctorModal(true)}><Plus className="h-4 w-4" /> Add doctor</Button>} />}
          </section>

          <section id="appointments" className="scroll-mt-24">
            <SectionTitle eyebrow="Patient visits" title="Appointments" action={<Button variant="secondary" onClick={downloadCsv}><Download className="h-4 w-4" /> Download CSV report</Button>} />
            {appointments.length ? <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Patient</th><th className="px-5 py-3">Doctor</th><th className="px-5 py-3">Date & time</th><th className="px-5 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{appointments.map((appointment) => <tr key={appointment._id}><td className="px-5 py-4 font-medium text-slate-900">{appointment.patientId?.name}</td><td className="px-5 py-4 text-slate-600">{appointment.doctorId?.userId?.name}</td><td className="px-5 py-4 text-slate-600">{appointment.appointmentDate} · {appointment.slotTime}</td><td className="px-5 py-4"><StatusBadge status={appointment.status} /></td></tr>)}</tbody></table></div></div> : <EmptyState title="No appointments yet" description="Patient bookings will show up in this list." />}
          </section>
        </>
      )}

      {doctorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="add-doctor-title">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-teal-700">Care team</p><h2 id="add-doctor-title" className="mt-1 font-heading text-xl font-bold text-slate-900">Add a doctor</h2></div><button onClick={() => setDoctorModal(false)} className="rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100">Close</button></div>
            <form onSubmit={createDoctor} className="grid gap-4 sm:grid-cols-2">
              <Field label="Doctor name" value={doctorForm.name} onChange={(event) => setDoctorForm({ ...doctorForm, name: event.target.value })} required />
              <Field label="Email" type="email" value={doctorForm.email} onChange={(event) => setDoctorForm({ ...doctorForm, email: event.target.value })} required />
              <Field label="Temporary password" type="password" minLength={6} value={doctorForm.password} onChange={(event) => setDoctorForm({ ...doctorForm, password: event.target.value })} required />
              <Field label="Phone" value={doctorForm.phone} onChange={(event) => setDoctorForm({ ...doctorForm, phone: event.target.value })} />
              <Field label="Specialization" value={doctorForm.specialization} onChange={(event) => setDoctorForm({ ...doctorForm, specialization: event.target.value })} required />
              <Field label="Qualification" value={doctorForm.qualification} onChange={(event) => setDoctorForm({ ...doctorForm, qualification: event.target.value })} required />
              <Field label="Experience (years)" type="number" min="0" value={doctorForm.experienceYears} onChange={(event) => setDoctorForm({ ...doctorForm, experienceYears: event.target.value })} />
              <Field label="Consultation fee (₹)" type="number" min="0" value={doctorForm.consultationFee} onChange={(event) => setDoctorForm({ ...doctorForm, consultationFee: event.target.value })} required />
              <Field label="Slot duration (minutes)" type="number" min="10" max="120" value={doctorForm.slotDurationMinutes} onChange={(event) => setDoctorForm({ ...doctorForm, slotDurationMinutes: event.target.value })} />
              <Field label="Working days (comma-separated)" value={doctorForm.workingDays} onChange={(event) => setDoctorForm({ ...doctorForm, workingDays: event.target.value })} />
              <Field label="Start time" type="time" value={doctorForm.startTime} onChange={(event) => setDoctorForm({ ...doctorForm, startTime: event.target.value })} />
              <Field label="End time" type="time" value={doctorForm.endTime} onChange={(event) => setDoctorForm({ ...doctorForm, endTime: event.target.value })} />
              <TextArea label="Short bio" rows={3} value={doctorForm.bio} onChange={(event) => setDoctorForm({ ...doctorForm, bio: event.target.value })} className="sm:col-span-2" />
              <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="secondary" type="button" onClick={() => setDoctorModal(false)}>Cancel</Button><Button type="submit"><Plus className="h-4 w-4" /> Create doctor profile</Button></div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
