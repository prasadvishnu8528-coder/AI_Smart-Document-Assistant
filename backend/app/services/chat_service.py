from sqlalchemy.orm import Session

from .. import config
from ..models import Document
from ..schemas import ChatLLM, ChatMessage
from .gemini_client import generate_json
from .rag import retrieve

NOT_FOUND = "This information was not found in the uploaded document."

SYSTEM = ("You are a document assistant. Answer ONLY from the document excerpts provided. "
          "Never use outside knowledge and never guess. If the excerpts do not contain the answer, set found to false.")


def answer_question(db: Session, doc: Document, question: str, history: list[ChatMessage]) -> dict:
    # For follow-ups ("explain that more"), include the previous user question in the search query.
    prev_user = [m.content for m in history if m.role == "user"][-1:]
    query = " ".join(prev_user + [question])
    hits = retrieve(db, doc.id, query, k=6)
    if not hits or hits[0][1] < config.SIMILARITY_THRESHOLD:
        return {"found": False, "answer": NOT_FOUND, "pages": []}

    context = "\n\n".join(f"[Page {c.page_number}]\n{c.text}" for c, _ in hits)
    convo = "\n".join(f"{m.role}: {m.content}" for m in history[-6:]) or "(none)"
    prompt = f"""Document excerpts:
{context}

Conversation so far:
{convo}

Question: {question}

Return JSON only: {{"found": true or false, "answer": "<clear markdown answer using only the excerpts>", "pages": [page numbers you actually used]}}"""
    out = generate_json(prompt, ChatLLM, system=SYSTEM)
    if not out.found:
        return {"found": False, "answer": NOT_FOUND, "pages": []}
    allowed = {c.page_number for c, _ in hits}
    pages = sorted(set(out.pages) & allowed) or sorted(allowed)[:3]
    return {"found": True, "answer": out.answer, "pages": pages}
