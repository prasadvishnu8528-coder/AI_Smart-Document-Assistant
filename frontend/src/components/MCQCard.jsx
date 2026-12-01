import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { PageTags } from "./ui.jsx";

const LETTERS = ["A", "B", "C", "D"];
const LEVEL = { easy: "bg-emerald-100 text-emerald-800", medium: "bg-amber-100 text-amber-800", hard: "bg-red-100 text-red-800" };

/** Click an option to see whether it is right, plus the explanation. */
export default function MCQCard({ q, index }) {
  const [picked, setPicked] = useState(null);
  const answered = picked !== null;
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="font-bold text-ink">{index + 1}. {q.question}</h3>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${LEVEL[q.difficulty] || ""}`}>{q.difficulty}</span>
      </div>
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const correct = i === q.correct_index;
          let style = "border-slate-300 hover:bg-slate-50";
          if (answered && correct) style = "border-emerald-500 bg-emerald-50";
          else if (answered && i === picked) style = "border-red-400 bg-red-50";
          return (
            <button key={i} disabled={answered} onClick={() => setPicked(i)}
              className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${style}`}>
              <span className="font-bold text-slate-500">{LETTERS[i]}</span><span className="flex-1">{opt}</span>
              {answered && correct && <CheckCircle2 size={18} className="text-emerald-600" />}
              {answered && !correct && i === picked && <XCircle size={18} className="text-red-500" />}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
          <p><span className="font-bold text-ink">Why: </span>{q.explanation}</p>
          {q.page && <div className="mt-1"><PageTags pages={[q.page]} /></div>}
        </div>
      )}
    </div>
  );
}
