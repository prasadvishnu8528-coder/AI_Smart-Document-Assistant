import { useRef, useState } from "react";
import { CheckCircle2, Loader2, UploadCloud } from "lucide-react";
import { api } from "../api/client.js";
import { ErrorBanner } from "./ui.jsx";

const MAX_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 20;

export default function UploadZone({ onUploaded }) {
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | uploading | done
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function handle(file) {
    if (!file) return;
    setError("");
    if (!file.name.toLowerCase().endsWith(".pdf")) return setError("Only PDF files are allowed.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`File is too large. The limit is ${MAX_MB} MB.`);
    setName(file.name);
    setStatus("uploading");
    try {
      const doc = await api.uploadPdf(file);
      setStatus("done");
      onUploaded?.(doc);
    } catch (e) { setStatus("idle"); setError(e.message); }
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }}
        className={`card border-2 border-dashed p-10 text-center transition-colors ${drag ? "border-brand-600 bg-brand-50" : "border-slate-300"}`}>
        {status === "uploading" ? (
          <div role="status"><Loader2 className="mx-auto animate-spin text-brand-600" size={36} />
            <p className="mt-3 font-bold text-ink">Processing {name}</p>
            <p className="text-sm text-slate-600">Extracting text and building the search index. Large files can take a minute.</p></div>
        ) : (
          <>
            {status === "done" ? <CheckCircle2 className="mx-auto text-emerald-600" size={36} /> : <UploadCloud className="mx-auto text-brand-600" size={36} />}
            <p className="mt-3 font-bold text-ink">{status === "done" ? `${name} is ready` : "Drop a PDF here"}</p>
            <p className="text-sm text-slate-600">Text-based PDFs up to {MAX_MB} MB. Scanned images are not supported.</p>
            <button className="btn-primary mt-4" onClick={() => input.current?.click()}>Choose a PDF</button>
          </>
        )}
        <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => handle(e.target.files[0])} />
      </div>
      <ErrorBanner message={error} onClose={() => setError("")} />
    </div>
  );
}
