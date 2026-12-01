from sqlalchemy.orm import Session

from .. import config
from ..models import Document
from ..schemas import MCQBatch, MCQItem
from ..utils.errors import AppError
from .doc_text import get_document_text
from .gemini_client import generate_json
from .rag import retrieve

SYSTEM = "You write accurate exam MCQs strictly from the provided study material. Never use facts that are not in it."

LEVELS = {
    "easy": "All questions easy (direct recall).",
    "medium": "All questions medium (understanding and application).",
    "hard": "All questions difficult (analysis, multi-step reasoning).",
    "mixed": "Mix roughly equal numbers of easy, medium and difficult questions.",
}


def generate_mcqs(db: Session, doc: Document, count: int, difficulty: str, topic: str | None = None) -> list[MCQItem]:
    if topic and topic.strip():
        hits = retrieve(db, doc.id, topic.strip(), k=10)
        if not hits or hits[0][1] < config.SIMILARITY_THRESHOLD:
            raise AppError(404, f'The topic "{topic.strip()}" was not found in this document.')
        context = "\n\n".join(f"[Page {c.page_number}]\n{c.text}" for c, _ in hits)
    else:
        context = get_document_text(db, doc.id, 40000)

    prompt = f"""Create {count} multiple-choice questions from the material below.
{LEVELS[difficulty]}
Rules: exactly 4 distinct options, exactly one correct, plausible wrong options, a short explanation of why the answer is correct, and the page number it came from.

Return JSON only:
{{"questions": [{{"question": "...", "options": ["A", "B", "C", "D"], "correct_index": 0, "explanation": "...", "difficulty": "easy|medium|hard", "page": 1}}]}}

Material:
{context}"""
    result = generate_json(prompt, MCQBatch, system=SYSTEM)
    if not result.questions:
        raise AppError(502, "The AI did not return any questions. Please try again.")
    return result.questions[:count]
