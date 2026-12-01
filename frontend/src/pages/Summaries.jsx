import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { api } from "../api/client.js";
import { useApp } from "../context/AppContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { DocumentGate, ErrorBanner, Loader, PageHeader } from "../components/ui.jsx";

const MODES = [
  ["full", "Full summary"], ["chapter", "Chapter-wise"], ["topic", "Topic-wise"],
  ["simple", "Explain simply"], ["revision", "Revision notes"],
];

function Inner() {
  const { activeDoc } = useApp();
  const [mode, setMode] = useState("full");
  const [result, setResult] = useState(null);
  const { loading, error, run, setError } = useAsync();

  async function generate() {
    setResult(null);
    const res = await run(() => api.summarize(activeDoc.id, mode));
    if (res) setResult(res);
  }

  return (
    <>
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-48 flex-1"><label className="label" htmlFor="mode">Summary type</label>
          <select id="mode" className="input" value={mode} onChange={(e) => setMode(e.target.value)}>{MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <button className="btn-primary" onClick={generate} disabled={loading}>Generate</button>
      </div>
      <ErrorBanner message={error} onClose={() => setError("")} />
      {loading && <Loader text="Reading the document and writing your summary..." />}
      {result && <article className="card md p-6"><ReactMarkdown>{result.summary}</ReactMarkdown></article>}
    </>
  );
}

export default function Summaries() {
  return (<><PageHeader title="Summaries" subtitle="Full, chapter-wise or topic-wise summaries, simple explanations and revision notes." /><DocumentGate><Inner /></DocumentGate></>);
}
