import { useState } from "react";
import { api } from "../api/client.js";
import { useApp } from "../context/AppContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import MCQCard from "../components/MCQCard.jsx";
import { DocumentGate, ErrorBanner, Loader, PageHeader } from "../components/ui.jsx";

function Inner() {
  const { activeDoc } = useApp();
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState("mixed");
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState(null);
  const { loading, error, run, setError } = useAsync();

  async function generate() {
    setQuestions(null);
    const res = await run(() => api.generateMcq(activeDoc.id, count, difficulty, topic.trim()));
    if (res) setQuestions(res.questions);
  }

  return (
    <>
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-4">
        <div><label className="label" htmlFor="n">Questions</label><input id="n" type="number" min={1} max={20} className="input" value={count} onChange={(e) => setCount(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} /></div>
        <div><label className="label" htmlFor="d">Level</label>
          <select id="d" className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="mixed">Mixed</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Difficult</option></select></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="t">Topic (optional)</label><input id="t" className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Leave empty to cover the whole document" maxLength={200} /></div>
        <div className="sm:col-span-4"><button className="btn-primary" onClick={generate} disabled={loading}>Generate MCQs</button></div>
      </div>
      <ErrorBanner message={error} onClose={() => setError("")} />
      {loading && <Loader text="Writing questions from your material..." />}
      {questions && <div className="space-y-4">{questions.map((q, i) => <MCQCard key={i} q={q} index={i} />)}</div>}
    </>
  );
}

export default function MCQPractice() {
  return (<><PageHeader title="MCQ practice" subtitle="Pick an answer to see the correct option and why." /><DocumentGate><Inner /></DocumentGate></>);
}
