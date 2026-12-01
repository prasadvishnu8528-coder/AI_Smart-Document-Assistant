const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
const TOKEN_KEY = "asda_token";
let pending = null;

async function ensureToken() {
  const saved = localStorage.getItem(TOKEN_KEY);
  if (saved) return saved;
  if (!pending) {
    pending = fetch(`${BASE}/session`, { method: "POST" })
      .then((r) => r.json())
      .then((d) => { localStorage.setItem(TOKEN_KEY, d.token); return d.token; })
      .finally(() => { pending = null; });
  }
  return pending;
}

function messageFrom(data, status) {
  if (data && typeof data.detail === "string") return data.detail;
  return `Request failed (${status}).`;
}

async function request(path, { method = "GET", body, form } = {}, retry = true) {
  let token;
  try { token = await ensureToken(); } catch { throw new Error("Cannot reach the server. Check that the backend is running."); }
  const headers = { "X-User-Token": token };
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error("Cannot reach the server. Check that the backend is running.");
  }
  if (res.status === 401 && retry) {
    localStorage.removeItem(TOKEN_KEY);
    return request(path, { method, body, form }, false);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(messageFrom(data, res.status));
  return data;
}

export const api = {
  listDocuments: () => request("/documents"),
  getDocument: (id) => request(`/documents/${id}`),
  deleteDocument: (id) => request(`/documents/${id}`, { method: "DELETE" }),
  stats: () => request("/stats"),
  uploadPdf: (file) => { const f = new FormData(); f.append("file", file); return request("/upload-pdf", { method: "POST", form: f }); },
  chat: (document_id, question, history) => request("/chat", { method: "POST", body: { document_id, question, history } }),
  summarize: (document_id, mode) => request("/summarize", { method: "POST", body: { document_id, mode } }),
  analyzeExam: (document_id, exam) => request("/analyze-exam", { method: "POST", body: { document_id, exam } }),
  matchPyq: (document_id, exam) => request("/match-pyq", { method: "POST", body: { document_id, exam: exam || null } }),
  pyqCount: () => request("/pyq/count"),
  generateMcq: (document_id, count, difficulty, topic) => request("/generate-mcq", { method: "POST", body: { document_id, count, difficulty, topic: topic || null } }),
  generateQuiz: (document_id, count, difficulty) => request("/generate-quiz", { method: "POST", body: { document_id, count, difficulty } }),
  submitQuiz: (quizId, answers) => request(`/quiz/${quizId}/submit`, { method: "POST", body: { answers } }),
};
