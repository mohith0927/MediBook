import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Clock3, MapPin, Phone, Stethoscope } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { Button, EmptyState, Photo, SectionTitle, Spinner } from "../components/UI";

export default function ClinicDetails() {
  const { id } = useParams();
  const [clinic, setClinic] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get(`/clinics/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setClinic(data.clinic);
        setDoctors(data.doctors || []);
        setServices(data.services || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Clinic details could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="mx-auto max-w-6xl px-4"><Spinner label="Loading clinic details" /></div>;
  if (error || !clinic) {
    return <div className="mx-auto max-w-4xl px-4 py-16"><EmptyState title="Clinic unavailable" description={error || "This clinic could not be found."} action={<Link to="/"><Button variant="secondary"><ArrowLeft className="h-4 w-4" /> Browse clinics</Button></Link>} /></div>;
  }

  return (
    <main className="page-enter">
      <section className="relative h-[280px] overflow-hidden bg-slate-950 md:h-[370px]">
        <Photo src={clinic.imageUrl || clinic.logoUrl} alt={`${clinic.name} healthcare center`} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1280px] flex-col justify-end px-4 pb-8 text-white lg:px-8">
          <Link to="/" className="mb-auto mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-sm font-medium backdrop-blur-sm hover:bg-white/25"><ArrowLeft className="h-4 w-4" /> All clinics</Link>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1 bg-teal-700 px-2.5 py-1 text-xs font-bold text-white"><BadgeCheck className="h-3.5 w-3.5" /> Approved hospital</span>
              <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight md:text-5xl">{clinic.name}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-white/85"><MapPin className="h-4 w-4" /> {clinic.city}</p>
            </div>
            <Link to="/#doctors"><Button variant="secondary">Meet the doctors <ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8">
        <div>
          <section className="mb-10">
            <SectionTitle eyebrow="Our care" title="Services at this clinic" />
            {services.length ? <div className="flex flex-wrap gap-2">{services.map((service) => <span key={service.id} className="rounded-full border border-teal-100 bg-teal-50 px-3.5 py-2 text-sm font-medium text-teal-900">{service.service_name}</span>)}</div> : <p className="text-sm text-slate-500">Contact the clinic for its current service list.</p>}
          </section>

          <section>
            <SectionTitle eyebrow="Care team" title="Doctors at this clinic" description="Choose a doctor to view available appointment times." />
            {doctors.length ? (
              <div className="space-y-3">
                {doctors.map((doctor) => (
                  <article key={doctor._id} className="flex flex-col gap-4 border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
                    <Photo src={doctor.avatarUrl} alt={doctor.userId?.name || "Doctor"} fallbackLabel={doctor.userId?.name} imageClassName="object-top" className="h-24 w-24 shrink-0 rounded-xl border border-slate-200 bg-slate-100" />
                    <div className="min-w-0 flex-1">
                      <p className="inline-flex bg-teal-50 px-2 py-1 text-xs font-bold uppercase tracking-wide text-teal-900">{doctor.specialization}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <h3 className="font-heading text-lg font-extrabold text-slate-950">{doctor.userId?.name || "MediBook Doctor"}</h3>
                        <span title="Verified doctor" className="inline-flex shrink-0 text-emerald-700"><BadgeCheck className="h-4 w-4" /><span className="sr-only">Verified</span></span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-slate-600">{clinic.name} · {clinic.city}</p>
                      <p className="mt-1 text-sm text-slate-500">{doctor.qualification}</p>
                      <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-600"><Clock3 className="h-3.5 w-3.5" /> {doctor.experienceYears} years experience · ₹{doctor.consultationFee} consultation</p>
                    </div>
                    <Link to={`/doctors/${doctor._id}/book`} className="sm:shrink-0"><Button className="w-full rounded-none sm:w-auto"><Stethoscope className="h-4 w-4" /> Book Slot</Button></Link>
                  </article>
                ))}
              </div>
            ) : <EmptyState title="No doctors listed yet" description="Please check back soon or contact the clinic directly." />}
          </section>
        </div>

        <aside className="h-fit border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="font-heading text-lg font-bold text-slate-900">Visit the clinic</h2>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" /><div><p className="font-medium text-slate-800">{clinic.address}</p><p className="mt-1 text-slate-500">{clinic.city}</p></div></div>
            {clinic.phone && <a href={`tel:${clinic.phone}`} className="flex gap-3 text-slate-700 hover:text-teal-800"><Phone className="h-4 w-4 text-teal-700" />{clinic.phone}</a>}
            {clinic.description && <p className="border-t border-slate-100 pt-4 leading-6 text-slate-500">{clinic.description}</p>}
          </div>
          <div className="mt-5 rounded-xl bg-teal-50 p-4 text-sm leading-6 text-teal-900">Book online to see current availability and choose a time that works for you.</div>
        </aside>
      </div>
    </main>
  );
}
