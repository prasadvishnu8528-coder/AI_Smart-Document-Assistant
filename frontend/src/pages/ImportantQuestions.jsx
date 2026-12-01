import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { DocumentGate, EmptyState, PageHeader, PageTags, PriorityBadge } from "../components/ui.jsx";

function Inner() {
  const { activeDoc, analyses } = useApp();
  const [filter, setFilter] = useState("all");
  const data = analyses[activeDoc.id];
  if (!data) {
    return <EmptyState title="No analysis yet" text="Run the exam analyzer for this document to see its important questions here."
      action={<Link to="/exam" className="btn-primary mt-4">Open exam analyzer</Link>} />;
  }
  const qs = data.important_questions.filter((q) => filter === "all" || q.priority === filter);
  const count = (p) => data.important_questions.filter((q) => q.priority === p).length;
  return (
    <>
      <p className="mb-4 text-sm text-slate-600">Based on your {data.exam} analysis. These are AI-suggested questions, not verified previous-year questions.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {[["all", `All (${data.important_questions.length})`], ["high", `High (${count("high")})`], ["medium", `Medium (${count("medium")})`], ["low", `Low (${count("low")})`]].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)} className={filter === v ? "btn-primary" : "btn-secondary"}>{l}</button>
        ))}
      </div>
      <div className="card divide-y divide-slate-100">
        {qs.length === 0 && <p className="p-4 text-slate-600">No questions at this priority.</p>}
        {qs.map((q, i) => (
          <div key={i} className="p-4"><div className="mb-1 flex flex-wrap items-center gap-2"><PriorityBadge level={q.priority} /><span className="text-xs text-slate-500">{q.difficulty}</span><PageTags pages={q.pages} /></div><p className="text-ink">{q.question}</p></div>
        ))}
      </div>
    </>
  );
}

export default function ImportantQuestions() {
  return (<><PageHeader title="Important questions" subtitle="Filter the questions from your exam analysis by priority." /><DocumentGate><Inner /></DocumentGate></>);
}
