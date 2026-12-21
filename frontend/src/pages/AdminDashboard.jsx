import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Building2, CheckCircle2, Clock3, LayoutDashboard, Users, XCircle } from "lucide-react";
import api from "../api/axios";
import { Button, DashboardLayout, EmptyState, Notice, SectionTitle, Spinner, StatusBadge, TextArea } from "../components/UI";

const links = [
  { to: "/admin", label: "Platform overview", icon: LayoutDashboard },
];
const filters = ["all", "pending", "approved", "rejected"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState("");
  const [rejecting, setRejecting] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [notice, setNotice] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/stats");
      setStats(data.stats);
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Platform statistics could not be loaded." });
    }
  }, []);

  const loadClinics = useCallback(async (status) => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/clinics", { params: status === "all" ? {} : { status } });
      setClinics(data.clinics || []);
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Clinic applications could not be loaded." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadClinics(filter); }, [filter, loadClinics]);

  const approve = async (clinicId) => {
    setActionId(clinicId);
    try {
      await api.patch(`/admin/clinics/${clinicId}/approve`);
      setNotice({ type: "success", message: "Clinic approved and added to public search." });
      await Promise.all([loadClinics(filter), loadStats()]);
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Clinic could not be approved." });
    } finally {
      setActionId("");
    }
  };

  const reject = async (event) => {
    event.preventDefault();
    if (!rejectionReason.trim() || !rejecting) return;
    setActionId(rejecting._id);
    try {
      await api.patch(`/admin/clinics/${rejecting._id}/reject`, { rejectionReason: rejectionReason.trim() });
      setNotice({ type: "success", message: `${rejecting.name} was rejected.` });
      setRejecting(null);
      setRejectionReason("");
      await Promise.all([loadClinics(filter), loadStats()]);
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message || "Clinic could not be rejected." });
    } finally {
      setActionId("");
    }
  };

  return (
    <DashboardLayout title="MediBook admin" subtitle="Platform oversight" links={links}>
      <SectionTitle eyebrow="Platform overview" title="Clinic management" description="Review clinic applications and monitor activity across MediBook." />
      {notice && <div className="mb-5"><Notice notice={notice} onDismiss={() => setNotice(null)} /></div>}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          { key: "totalClinics", label: "Total clinics", icon: Building2, accent: "border-l-teal-600" },
          { key: "pendingClinics", label: "Pending review", icon: Clock3, accent: "border-l-amber-500" },
          { key: "approvedClinics", label: "Approved clinics", icon: BadgeCheck, accent: "border-l-emerald-600" },
          { key: "totalDoctors", label: "Doctors", icon: Users, accent: "border-l-sky-600" },
          { key: "totalPatients", label: "Patients", icon: Users, accent: "border-l-violet-500" },
          { key: "totalAppointments", label: "Appointments", icon: CheckCircle2, accent: "border-l-teal-600" },
        ].map((item) => {
          const Icon = item.icon;
          return <div key={item.key} className={`rounded-2xl border border-slate-200 border-l-4 ${item.accent} bg-white p-5`}><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{item.label}</p><Icon className="h-5 w-5 text-slate-400" /></div><p className="mt-3 font-heading text-3xl font-bold text-slate-900">{stats?.[item.key] ?? "—"}</p></div>;
        })}
      </div>

      <section>
        <SectionTitle eyebrow="Applications" title="Clinics" description="Review clinic details and update their approval status." />
        <div className="mb-4 flex flex-wrap gap-2">
          {filters.map((status) => <button key={status} onClick={() => setFilter(status)} className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize transition ${filter === status ? "border-teal-700 bg-teal-700 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-teal-200 hover:text-teal-800"}`}>{status}</button>)}
        </div>
        {loading ? <Spinner label="Loading clinic applications" /> : clinics.length ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Clinic</th><th className="px-5 py-3">Owner</th><th className="px-5 py-3">Location</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Actions</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {clinics.map((clinic) => (
                    <tr key={clinic._id}>
                      <td className="px-5 py-4"><p className="font-semibold text-slate-900">{clinic.name}</p><p className="mt-1 text-xs text-slate-500">{clinic.email}</p>{clinic.registrationNumber && <p className="mt-1 text-xs text-slate-400">Reg. {clinic.registrationNumber}</p>}</td>
                      <td className="px-5 py-4"><p className="font-medium text-slate-800">{clinic.ownerId?.name}</p><p className="mt-1 text-xs text-slate-500">{clinic.ownerId?.email}</p><p className="mt-1 text-xs text-slate-500">{clinic.ownerId?.phone}</p></td>
                      <td className="px-5 py-4 text-slate-600">{clinic.city}<p className="mt-1 text-xs text-slate-500">{clinic.address}</p></td>
                      <td className="px-5 py-4"><StatusBadge status={clinic.status} />{clinic.rejectionReason && <p className="mt-2 max-w-[190px] text-xs text-rose-600">{clinic.rejectionReason}</p>}</td>
                      <td className="px-5 py-4">
                        {clinic.status === "pending" ? <div className="flex gap-2"><Button className="px-3 py-2 text-xs" disabled={actionId === clinic._id} onClick={() => approve(clinic._id)}><CheckCircle2 className="h-3.5 w-3.5" /> Approve</Button><Button variant="secondary" className="px-3 py-2 text-xs text-rose-700 hover:bg-rose-50" disabled={actionId === clinic._id} onClick={() => { setRejecting(clinic); setRejectionReason(""); }}><XCircle className="h-3.5 w-3.5" /> Reject</Button></div> : <span className="text-xs text-slate-400">No action needed</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : <EmptyState title="No clinics in this view" description="Try a different status filter to review other clinic applications." />}
      </section>

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="reject-clinic-title">
          <form onSubmit={reject} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Clinic review</p>
            <h2 id="reject-clinic-title" className="mt-1 font-heading text-xl font-bold text-slate-900">Reject {rejecting.name}?</h2>
            <p className="mt-2 text-sm text-slate-500">Add a clear reason so the clinic owner understands what to address.</p>
            <TextArea className="mt-5" rows={4} label="Rejection reason" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} required />
            <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setRejecting(null)}>Keep pending</Button><Button type="submit" variant="danger" disabled={actionId === rejecting._id}><XCircle className="h-4 w-4" /> Confirm rejection</Button></div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
