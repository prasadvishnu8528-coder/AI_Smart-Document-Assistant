# AI Smart Document Assistant

Upload a PDF, then chat with it, summarise it, analyse it for your exam, match its questions against verified previous-year questions, and practise with MCQs and timed-style tests.

**Stack:** React + Vite + Tailwind + Lucide · FastAPI + SQLite + PyMuPDF · Google Gemini (generation + embeddings, RAG)

## Setup

### 1. Backend
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate     Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # Windows: copy .env.example .env
# open .env and set GEMINI_API_KEY (get one at https://aistudio.google.com/apikey)
uvicorn app.main:app --reload --port 8000
```
Check http://localhost:8000/health and the API docs at http://localhost:8000/docs.

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open http://localhost:5173.

### 3. Backend tests (no Gemini key needed)
```bash
cd backend && pytest
```

## How it works
- **Upload:** PDF is validated (extension, `%PDF-` header, size), text is extracted page by page, split into chunks that remember their page, and embedded with Gemini. Scanned/image-only PDFs are rejected with a clear message.
- **Chat (RAG):** the question is embedded, the closest chunks are retrieved, and Gemini answers only from them. If the best match is below `SIMILARITY_THRESHOLD`, or the model says the answer is missing, the app replies "not found in the document". Page references come only from retrieved chunks.
- **Exam analyzer:** priorities are labelled as AI estimates, never as confirmed PYQs.
- **PYQ matcher:** compares questions extracted from your PDF only with the `pyq` table (exact + semantic match). No match shows "No verified PYQ match found."
- **Quiz:** correct answers stay on the server until you submit.
- **User isolation:** `POST /session` gives each browser an anonymous token (`X-User-Token`). Every document, quiz and file lookup is filtered by it. This is not a login system; clearing browser storage loses access to your documents.

## Adding verified PYQs
The matcher is empty until you add real, verified data. Set `ADMIN_KEY` in `backend/.env`, then:
```bash
curl -X POST http://localhost:8000/pyq/import \
  -H "Content-Type: application/json" -H "X-Admin-Key: YOUR_ADMIN_KEY" \
  -d '{"items":[{"exam":"GATE","year":2021,"question":"Full question text here","source":"GATE 2021 CS, Q12"}]}'
```
Only import questions you have verified from official papers.

## API
`POST /session` · `POST /upload-pdf` · `GET /documents` · `GET /documents/{id}` · `DELETE /documents/{id}` · `GET /stats` · `POST /chat` · `POST /summarize` · `POST /analyze-exam` · `POST /match-pyq` · `POST /generate-mcq` · `POST /generate-quiz` · `POST /quiz/{id}/submit` · `GET /pyq/count` · `POST /pyq/import` (admin)

## Troubleshooting
- **"GEMINI_API_KEY is not set"** - fill `backend/.env` and restart uvicorn.
- **AI service error** - check the key, that `GEMINI_MODEL` / `GEMINI_EMBED_MODEL` names are available to your account, and your quota.
- **Too many "not found" answers** - lower `SIMILARITY_THRESHOLD` (e.g. 0.4).
- **CORS error** - add your frontend URL to `CORS_ORIGINS`.
- Long PDFs: summaries and analysis sample the document to stay within model limits.

## Known limitations
No OCR for scanned PDFs; no user accounts; embeddings are compared in memory (fine for personal use, not for thousands of documents).
