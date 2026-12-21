import { useState } from "react";
import { Menu, X, ChevronRight, LoaderCircle, HeartPulse } from "lucide-react";
import { NavLink } from "react-router-dom";

export function Button({ children, variant = "primary", className = "", ...props }) {
  const styles = variant === "secondary"
    ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
    : variant === "ghost"
      ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      : variant === "danger"
        ? "bg-rose-600 text-white hover:bg-rose-700"
        : "bg-teal-700 text-white hover:bg-teal-800";
  return (
    <button className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Field({ label, className = "", inputRef, ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>}
      <input ref={inputRef} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-700/10 placeholder:text-slate-400" {...props} />
    </label>
  );
}

export function TextArea({ label, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>}
      <textarea className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-700/10 placeholder:text-slate-400" {...props} />
    </label>
  );
}

export function SelectField({ label, className = "", children, ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>}
      <select className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-700/10" {...props}>
        {children}
      </select>
    </label>
  );
}

export function Photo({ src, alt, className = "", imageClassName = "", fallbackLabel = "", loading = "lazy" }) {
  const [failedSrc, setFailedSrc] = useState("");
  const positionClass = className.split(/\s+/).includes("absolute") ? "" : "relative";
  const failed = failedSrc === src;
  const initials = fallbackLabel
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <div className={`photo-fallback ${positionClass} overflow-hidden bg-slate-200 ${className}`}>
      {src && !failed && (
        <img
          src={src}
          alt={alt}
          className={`absolute inset-0 h-full w-full object-cover ${imageClassName}`}
          loading={loading}
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      )}
      {(failed || !src) && initials && (
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-white">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-teal-200 bg-teal-50 font-heading text-lg font-extrabold text-teal-900">
            {initials}
          </span>
        </span>
      )}
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
      <LoaderCircle className="h-5 w-5 animate-spin text-teal-700" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, description, icon: Icon = HeartPulse, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="mb-4 rounded-full bg-teal-50 p-3 text-teal-700"><Icon className="h-6 w-6" /></div>
      <h3 className="font-heading text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ notice, onDismiss }) {
  if (!notice) return null;
  const isError = notice.type === "error";
  return (
    <div role="status" className={`flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${isError ? "border-rose-200 bg-rose-50 text-rose-800" : "border-teal-200 bg-teal-50 text-teal-900"}`}>
      <span>{notice.message}</span>
      {onDismiss && <button aria-label="Dismiss message" onClick={onDismiss} className="opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const colors = {
    booked: "bg-sky-50 text-sky-700 ring-sky-200",
    completed: "bg-teal-50 text-teal-800 ring-teal-200",
    cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
    no_show: "bg-rose-50 text-rose-700 ring-rose-200",
    pending: "bg-amber-50 text-amber-800 ring-amber-200",
    approved: "bg-teal-50 text-teal-800 ring-teal-200",
    rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${colors[status] || "bg-slate-100 text-slate-600 ring-slate-200"}`}>
      {String(status || "unknown").replace("_", " ")}
    </span>
  );
}

export function SectionTitle({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">{eyebrow}</p>}
        <h2 className="font-heading text-2xl font-extrabold tracking-tight text-slate-950 md:text-3xl">{title}</h2>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function DashboardLayout({ title, subtitle, links, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 lg:px-8">
      {open && <button aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-[280px] border-r border-slate-200 bg-white px-5 pt-20 transition-transform lg:sticky lg:top-[88px] lg:z-0 lg:h-[calc(100vh-112px)] lg:translate-x-0 lg:rounded-2xl lg:border lg:pt-5 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <button onClick={() => setOpen(false)} aria-label="Close navigation" className="absolute right-4 top-20 text-slate-500 lg:hidden"><X className="h-5 w-5" /></button>
        <div className="border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-2 text-teal-700"><HeartPulse className="h-5 w-5" /></div>
            <div>
              <p className="font-heading text-sm font-bold text-slate-900">{title}</p>
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>
        </div>
        <nav className="mt-5 space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
            >
              <Icon className="h-4 w-4" />
              {label}
              <ChevronRight className="ml-auto h-4 w-4 opacity-40" />
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-5 left-5 right-5 hidden rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500 lg:block">
          Your care workspace, organized in one place.
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <button onClick={() => setOpen(true)} className="mb-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 lg:hidden">
          <Menu className="h-4 w-4" /> Menu
        </button>
        <div className="page-enter">{children}</div>
      </main>
    </div>
  );
}

export const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-700/10";
