import { useEffect, useState } from "react";
import { BadgeCheck, SearchX } from "lucide-react";
import { api } from "../api/client.js";
import { EXAMS } from "../constants.js";
import { useApp } from "../context/AppContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { DocumentGate, ErrorBanner, Loader, PageHeader, PageTags } from "../components/ui.jsx";

function Inner() {
  const { activeDoc } = useApp();
  const [exam, setExam] = useState("");
  const [count, setCount] = useState(null);
  const [result, setResult] = useState(null);
  const { loading, error, run, setError } = useAsync();

  useEffect(() => { api.pyqCount().then(setCount).catch(() => {}); }, []);
  useEffect(() => { setResult(null); }, [activeDoc.id]);

  async function match() {
    setResult(null);
    const res = await run(() => api.matchPyq(activeDoc.id, exam));
    if (res) setResult(res);
  }

  return (
    <>
      <div className="card mb-4 p-4">
        <p className="mb-3 text-sm text-slate-600">
          Questions from your PDF are compared only with the verified PYQ database
          {count ? <> ({count.total} questions{count.exams.length ? `: ${count.exams.map((e) => `${e.exam} ${e.count}`).join(", ")}` : ""})</> : ""}. Nothing is guessed.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1"><label className="label" htmlFor="pyq-exam">Exam filter</label>
            <select id="pyq-exam" className="input" value={exam} onChange={(e) => setExam(e.target.value)}>
              <option value="">All exams</option>{EXAMS.filter((x) => x !== "Other").map((x) => <option key={x}>{x}</option>)}</select></div>
          <button className="btn-primary" onClick={match} disabled={loading}>Find PYQ matches</button>
        </div>
      </div>
      <ErrorBanner message={error} onClose={() => setError("")} />
      {loading && <Loader text="Extracting questions and comparing them with the PYQ database..." />}
      {result && (
        <>
          <p className="mb-3 font-semibold text-ink">{result.message}</p>
          <div className="space-y-3">
            {result.results.map((r, i) => (
              <div key={i} className="card p-4">
                <div className="mb-1 flex items-center gap-2 text-sm text-slate-500">From your PDF <PageTags pages={r.page ? [r.page] : []} /></div>
                <p className="text-ink">{r.question}</p>
                {r.matches.length === 0 ? (
                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><SearchX size={16} /> {r.status}</p>
                ) : r.matches.map((m, j) => (
                  <div key={j} className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">
                    <div className="mb-1 flex flex-wrap items-center gap-2 font-semibold text-emerald-900">
                      <BadgeCheck size={16} /> {m.match_type === "exact" ? "Exact match" : `Similar (${Math.round(m.similarity * 100)}%)`} · {m.exam} {m.year}
                    </div>
                    <p className="text-slate-800">{m.question}</p>
                    <p className="mt-1 text-xs text-slate-600">Source: {m.source}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export default function PYQMatcher() {
  return (<><PageHeader title="PYQ matcher" subtitle="Find out whether questions in your PDF match verified previous-year questions." /><DocumentGate><Inner /></DocumentGate></>);
}
