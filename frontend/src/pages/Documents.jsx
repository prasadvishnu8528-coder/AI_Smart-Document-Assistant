import { useState } from "react";
import { Eye, Trash2 } from "lucide-react";
import { api } from "../api/client.js";
import { useApp } from "../context/AppContext.jsx";
import UploadZone from "../components/UploadZone.jsx";
import { ErrorBanner, Loader, PageHeader } from "../components/ui.jsx";

export default function Documents() {
  const { documents, loadingDocs, refreshDocuments, setActiveId, activeId } = useApp();
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);

  async function remove(d) {
    if (!window.confirm(`Delete "${d.filename}"? This cannot be undone.`)) return;
    try { await api.deleteDocument(d.id); setDetail(null); await refreshDocuments(); } catch (e) { setError(e.message); }
  }
  async function view(d) {
    try { setDetail(await api.getDocument(d.id)); } catch (e) { setError(e.message); }
  }

  return (
    <>
      <PageHeader title="Documents" subtitle="Everything you upload is private to this browser session." />
      <UploadZone onUploaded={(doc) => { setActiveId(doc.id); refreshDocuments(); }} />
      <ErrorBanner message={error} onClose={() => setError("")} />
      <h2 className="mb-3 mt-8 text-lg font-bold text-ink">Uploaded documents</h2>
      {loadingDocs ? <Loader /> : documents.length === 0 ? <p className="text-slate-600">No documents yet.</p> : (
        <div className="card divide-y divide-slate-100">
          {documents.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="font-semibold text-ink">{d.filename} {d.id === activeId && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">active</span>}</div>
                <div className="text-sm text-slate-500">{d.page_count} pages · {d.status} · {new Date(d.created_at + "Z").toLocaleDateString()}</div>
              </div>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setActiveId(d.id)}>Use</button>
                <button className="btn-secondary" aria-label="Preview pages" onClick={() => view(d)}><Eye size={16} /></button>
                <button className="btn-secondary text-red-700" aria-label="Delete document" onClick={() => remove(d)}><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {detail && (
        <section className="card mt-6 p-5">
          <h3 className="mb-3 font-bold text-ink">{detail.filename}: page previews</h3>
          <div className="max-h-96 space-y-3 overflow-y-auto">
            {detail.pages.map((p) => (
              <div key={p.page_number} className="rounded-lg bg-slate-50 p-3 text-sm">
                <div className="mb-1 font-semibold text-slate-700">Page {p.page_number} <span className="font-normal text-slate-500">({p.char_count} characters)</span></div>
                <p className="text-slate-600">{p.preview || "No text on this page."}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
