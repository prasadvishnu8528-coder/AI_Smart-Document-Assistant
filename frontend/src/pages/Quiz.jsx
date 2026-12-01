import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { api } from "../api/client.js";
import { useApp } from "../context/AppContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { DocumentGate, ErrorBanner, Loader, PageHeader, PageTags } from "../components/ui.jsx";

const LETTERS = ["A", "B", "C", "D"];

function Inner() {
  const { activeDoc } = useApp();
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("mixed");
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const { loading, error, run, setError } = useAsync();

  async function start() {
    setResult(null);
    const q = await run(() => api.generateQuiz(activeDoc.id, count, difficulty));
    if (q) { setQuiz(q); setAnswers(new Array(q.questions.length).fill(null)); }
  }
  async function submit() {
    const unanswered = answers.filter((a) => a === null).length;
    if (unanswered && !window.confirm(`${unanswered} question(s) are unanswered. Submit anyway?`)) return;
    const r = await run(() => api.submitQuiz(quiz.quiz_id, answers));
    if (r) setResult(r);
  }

  if (result) {
    return (
      <>
        <div className="card mb-6 p-6 text-center">
          <div className="text-4xl font-extrabold text-ink">{result.score} / {result.total}</div>
          <div className="mt-1 text-slate-600">{result.percentage}% correct</div>
          <button className="btn-primary mt-4" onClick={() => { setQuiz(null); setResult(null); }}>Take another test</button>
        </div>
        <div className="space-y-4">
          {result.results.map((r, i) => (
            <div key={i} className="card p-5">
              <h3 className="mb-3 flex items-start gap-2 font-bold text-ink">{r.is_correct ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={20} /> : <XCircle className="mt-0.5 shrink-0 text-red-500" size={20} />}{i + 1}. {r.question}</h3>
              <div className="space-y-1.5 text-sm">
                {r.options.map((o, j) => (
                  <div key={j} className={`rounded-lg border px-3 py-2 ${j === r.correct_index ? "border-emerald-500 bg-emerald-50" : j === r.selected ? "border-red-400 bg-red-50" : "border-slate-200"}`}>
                    <b className="mr-2 text-slate-500">{LETTERS[j]}</b>{o}
                    {j === r.correct_index && <span className="ml-2 font-semibold text-emerald-700">Correct answer</span>}
                    {j === r.selected && j !== r.correct_index && <span className="ml-2 font-semibold text-red-700">Your answer</span>}
                  </div>
                ))}
                {r.selected === null && <p className="text-slate-500">You skipped this question.</p>}
              </div>
              <p className="mt-3 text-sm"><b className="text-ink">Why: </b>{r.explanation}</p>
              {r.page && <PageTags pages={[r.page]} />}
            </div>
          ))}
        </div>
      </>
    );
  }

  if (quiz) {
    const done = answers.filter((a) => a !== null).length;
    return (
      <>
        <div className="sticky top-0 z-10 mb-4 flex items-center justify-between rounded-lg border border-slate-200 bg-white/95 p-3 backdrop-blur">
          <span className="text-sm font-semibold text-slate-700">{done} of {quiz.questions.length} answered</span>
          <button className="btn-primary" onClick={submit} disabled={loading}>Submit test</button>
        </div>
        <ErrorBanner message={error} onClose={() => setError("")} />
        <div className="space-y-4">
          {quiz.questions.map((q, i) => (
            <div key={i} className="card p-5">
              <h3 className="mb-3 font-bold text-ink">{i + 1}. {q.question}</h3>
              <div className="space-y-2" role="radiogroup">
                {q.options.map((o, j) => (
                  <button key={j} role="radio" aria-checked={answers[i] === j} onClick={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))}
                    className={`flex w-full gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${answers[i] === j ? "border-brand-600 bg-brand-50" : "border-slate-300 hover:bg-slate-50"}`}>
                    <b className="text-slate-500">{LETTERS[j]}</b>{o}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="card grid gap-3 p-4 sm:grid-cols-3">
        <div><label className="label" htmlFor="qn">Questions</label><input id="qn" type="number" min={1} max={30} className="input" value={count} onChange={(e) => setCount(Math.min(30, Math.max(1, Number(e.target.value) || 1)))} /></div>
        <div><label className="label" htmlFor="qd">Level</label>
          <select id="qd" className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="mixed">Mixed</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Difficult</option></select></div>
        <div className="flex items-end"><button className="btn-primary w-full" onClick={start} disabled={loading}>Start test</button></div>
      </div>
      <ErrorBanner message={error} onClose={() => setError("")} />
      {loading && <Loader text="Preparing your test..." />}
    </>
  );
}

export default function Quiz() {
  return (<><PageHeader title="Practice test" subtitle="Answer all questions, submit, then review your score and explanations." /><DocumentGate><Inner /></DocumentGate></>);
}
