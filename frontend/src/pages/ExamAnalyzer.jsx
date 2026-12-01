import { useState } from "react";
import { Info } from "lucide-react";
import { api } from "../api/client.js";
import { EXAMS } from "../constants.js";
import { useApp } from "../context/AppContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import MCQCard from "../components/MCQCard.jsx";
import { DocumentGate, ErrorBanner, Loader, PageHeader, PageTags, PriorityBadge } from "../components/ui.jsx";

function Inner() {
  const { activeDoc, analyses, setAnalyses } = useApp();
  const [exam, setExam] = useState("GATE");
  const [custom, setCustom] = useState("");
  const { loading, error, run, setError } = useAsync();
  const data = analyses[activeDoc.id];
  const target = exam === "Other" ? custom.trim() : exam;

  async function analyze() {
    if (!target) return setError("Enter the name of your exam.");
    const res = await run(() => api.analyzeExam(activeDoc.id, target));
    if (res) setAnalyses((a) => ({ ...a, [activeDoc.id]: res }));
  }

  return (
    <>
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-48 flex-1"><label className="label" htmlFor="exam">Target exam</label>
          <select id="exam" className="input" value={exam} onChange={(e) => setExam(e.target.value)}>{EXAMS.map((x) => <option key={x}>{x}</option>)}</select></div>
        {exam === "Other" && <div className="min-w-48 flex-1"><label className="label" htmlFor="custom">Exam name</label>
          <input id="custom" className="input" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="e.g. UPSC Prelims" maxLength={100} /></div>}
        <button className="btn-primary" onClick={analyze} disabled={loading}>Analyze for exam</button>
      </div>
      <ErrorBanner message={error} onClose={() => setError("")} />
      {loading && <Loader text="Analyzing the document for your exam. This can take up to a minute..." />}
      {data && !loading && (
        <div className="space-y-8">
          <div className="flex gap-3 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
            <Info size={18} className="mt-0.5 shrink-0" />
            <div><p>{data.disclaimer}</p>{data.confidence_note && <p className="mt-1 font-semibold">AI note: {data.confidence_note}</p>}</div>
          </div>

          <section><h2 className="mb-3 text-lg font-bold text-ink">Topics for {data.exam}</h2>
            {["high", "medium", "low"].map((lvl) => {
              const items = data.topics.filter((t) => t.priority === lvl);
              if (!items.length) return null;
              return (
                <div key={lvl} className="mb-4"><div className="mb-2"><PriorityBadge level={lvl} /></div>
                  <div className="card divide-y divide-slate-100">{items.map((t, i) => (
                    <div key={i} className="p-4"><div className="font-semibold text-ink">{t.topic}</div><p className="text-sm text-slate-600">{t.reason}</p><PageTags pages={t.pages} /></div>
                  ))}</div>
                </div>);
            })}
          </section>

          <section><h2 className="mb-3 text-lg font-bold text-ink">Important concepts</h2>
            <div className="grid gap-3 sm:grid-cols-2">{data.important_concepts.map((c, i) => (
              <div key={i} className="card p-4"><div className="font-semibold text-ink">{c.concept}</div><p className="mt-1 text-sm text-slate-600">{c.explanation}</p><PageTags pages={c.pages} /></div>
            ))}</div>
          </section>

          <section><h2 className="mb-1 text-lg font-bold text-ink">Likely exam-style questions</h2>
            <p className="mb-3 text-sm text-slate-600">AI-suggested, not confirmed previous-year questions.</p>
            <div className="card divide-y divide-slate-100">{data.important_questions.map((q, i) => (
              <div key={i} className="p-4"><div className="mb-1 flex flex-wrap items-center gap-2"><PriorityBadge level={q.priority} /><span className="text-xs text-slate-500">{q.difficulty}</span><PageTags pages={q.pages} /></div><p className="text-ink">{q.question}</p></div>
            ))}</div>
          </section>

          {data.suggested_mcqs.length > 0 && <section><h2 className="mb-3 text-lg font-bold text-ink">Suggested MCQs</h2>
            <div className="space-y-4">{data.suggested_mcqs.map((q, i) => <MCQCard key={i} q={q} index={i} />)}</div></section>}

          {data.practice_questions.length > 0 && <section><h2 className="mb-3 text-lg font-bold text-ink">Practice questions</h2>
            <ol className="card list-decimal space-y-2 p-5 pl-9">{data.practice_questions.map((q, i) => <li key={i}>{q}</li>)}</ol></section>}
        </div>
      )}
    </>
  );
}

export default function ExamAnalyzer() {
  return (<><PageHeader title="Exam analyzer" subtitle="See which parts of your material matter most for your target exam." /><DocumentGate><Inner /></DocumentGate></>);
}
