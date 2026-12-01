import { AlertCircle, Loader2, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-extrabold text-ink">{title}</h1>{subtitle && <p className="mt-1 max-w-2xl text-slate-600">{subtitle}</p>}</div>
      {children}
    </div>
  );
}

export function Loader({ text = "Working on it..." }) {
  return <div role="status" className="flex items-center gap-2 py-6 text-slate-600"><Loader2 className="animate-spin" size={20} /> {text}</div>;
}

export function ErrorBanner({ message, onClose }) {
  if (!message) return null;
  return (
    <div role="alert" className="my-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <AlertCircle size={18} className="mt-0.5 shrink-0" /><span className="flex-1">{message}</span>
      {onClose && <button onClick={onClose} className="font-semibold">Dismiss</button>}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return <div className="card p-10 text-center"><FileText className="mx-auto text-slate-400" size={32} /><h3 className="mt-3 font-bold text-ink">{title}</h3><p className="mx-auto mt-1 max-w-md text-slate-600">{text}</p>{action}</div>;
}

export function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Icon size={22} /></div>
      <div><div className="text-2xl font-extrabold text-ink">{value}</div><div className="text-sm text-slate-600">{label}</div></div>
    </div>
  );
}

const PRIORITY = { high: "bg-red-100 text-red-800", medium: "bg-amber-100 text-amber-800", low: "bg-emerald-100 text-emerald-800" };
export function PriorityBadge({ level }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${PRIORITY[level] || "bg-slate-100 text-slate-700"}`}>{level} priority</span>;
}

export function PageTags({ pages }) {
  if (!pages?.length) return null;
  return <span className="text-xs font-semibold text-slate-500">{pages.length > 1 ? "Pages" : "Page"} {pages.join(", ")}</span>;
}

/** Document selector shown at the top of every feature page. Renders an empty state if no PDF is uploaded. */
export function DocumentGate({ children }) {
  const { documents, loadingDocs, docsError, activeDoc, setActiveId } = useApp();
  if (loadingDocs) return <Loader text="Loading your documents..." />;
  if (docsError) return <ErrorBanner message={docsError} />;
  if (!documents.length) {
    return <EmptyState title="Upload a PDF first" text="This feature works on your uploaded study material."
      action={<Link to="/documents" className="btn-primary mt-4">Upload a PDF</Link>} />;
  }
  return (
    <>
      <div className="card mb-6 flex flex-wrap items-center gap-3 p-3">
        <FileText size={18} className="text-brand-600" />
        <label htmlFor="doc-select" className="text-sm font-semibold text-slate-700">Document</label>
        <select id="doc-select" className="input max-w-md flex-1" value={activeDoc?.id ?? ""} onChange={(e) => setActiveId(Number(e.target.value))}>
          {documents.map((d) => <option key={d.id} value={d.id}>{d.filename} ({d.page_count} pages)</option>)}
        </select>
      </div>
      {activeDoc && children}
    </>
  );
}
