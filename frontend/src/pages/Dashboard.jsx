import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpenCheck, FileText, Layers, Trophy } from "lucide-react";
import { api } from "../api/client.js";
import { useApp } from "../context/AppContext.jsx";
import UploadZone from "../components/UploadZone.jsx";
import { ErrorBanner, PageHeader, StatCard } from "../components/ui.jsx";

export default function Dashboard() {
  const { documents, refreshDocuments, setActiveId } = useApp();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { api.stats().then(setStats).catch((e) => setError(e.message)); }, [documents]);

  return (
    <>
      <PageHeader title="Your study dashboard" subtitle="Upload study material, then ask questions, summarise it, check exam relevance and practise." />
      <ErrorBanner message={error} />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FileText} label="Documents" value={stats?.documents ?? "-"} />
        <StatCard icon={Layers} label="Pages indexed" value={stats?.pages ?? "-"} />
        <StatCard icon={BookOpenCheck} label="Tests taken" value={stats?.quizzes_taken ?? "-"} />
        <StatCard icon={Trophy} label="Average score" value={stats?.average_score != null ? `${stats.average_score}%` : "-"} />
      </div>
      <UploadZone onUploaded={(doc) => { setActiveId(doc.id); refreshDocuments(); }} />
      {documents.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-ink">Recent documents</h2>
          <div className="card divide-y divide-slate-100">
            {documents.slice(0, 5).map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <div><div className="font-semibold text-ink">{d.filename}</div><div className="text-sm text-slate-500">{d.page_count} pages</div></div>
                <Link to="/chat" onClick={() => setActiveId(d.id)} className="btn-secondary">Ask questions</Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
