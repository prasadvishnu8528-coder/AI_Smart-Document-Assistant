import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Send } from "lucide-react";
import { api } from "../api/client.js";
import { useApp } from "../context/AppContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { DocumentGate, ErrorBanner, PageHeader } from "../components/ui.jsx";

function ChatInner() {
  const { activeDoc, chats, setChats } = useApp();
  const messages = chats[activeDoc.id] || [];
  const [text, setText] = useState("");
  const { loading, error, run, setError } = useAsync();
  const bottom = useRef(null);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length, loading]);

  const push = (docId, msg) => setChats((c) => ({ ...c, [docId]: [...(c[docId] || []), msg] }));

  async function send(e) {
    e.preventDefault();
    const question = text.trim();
    if (!question || loading) return;
    const docId = activeDoc.id;
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setText("");
    push(docId, { role: "user", content: question });
    const res = await run(() => api.chat(docId, question, history));
    if (res) push(docId, { role: "assistant", content: res.answer, pages: res.pages, found: res.found });
  }

  return (
    <div className="card flex h-[65vh] flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && <p className="py-10 text-center text-slate-500">Ask anything about <b>{activeDoc.filename}</b>. Answers come only from the document.</p>}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.role === "user" ? "bg-brand-600 text-white" : m.found === false ? "bg-amber-50 text-amber-900" : "bg-slate-100 text-slate-800"}`}>
              {m.role === "user" ? m.content : <div className="md"><ReactMarkdown>{m.content}</ReactMarkdown></div>}
              {m.pages?.length > 0 && <div className="mt-2 text-xs font-semibold text-slate-500">Source: {m.pages.length > 1 ? "pages" : "page"} {m.pages.join(", ")}</div>}
            </div>
          </div>
        ))}
        {loading && <div className="text-sm text-slate-500" role="status">Searching the document...</div>}
        <div ref={bottom} />
      </div>
      <div className="border-t border-slate-200 p-3">
        <ErrorBanner message={error} onClose={() => setError("")} />
        <form onSubmit={send} className="flex gap-2">
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question about this document" maxLength={2000} />
          <button className="btn-primary" disabled={loading || !text.trim()} aria-label="Send"><Send size={18} /></button>
        </form>
      </div>
    </div>
  );
}

export default function Chat() {
  return (<><PageHeader title="Ask your PDF" subtitle="Get answers with page references. Follow-up questions keep the context." /><DocumentGate><ChatInner /></DocumentGate></>);
}
