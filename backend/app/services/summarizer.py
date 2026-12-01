from sqlalchemy.orm import Session

from ..models import Document
from .doc_text import get_document_text, page_batches
from .gemini_client import generate_text

SYSTEM = "You summarise study material faithfully. Use only the provided text. Do not add facts that are not in it."

MODES = {
    "full": "Write a complete, well-organised summary of the whole document in markdown. Start with a 3-4 line overview, then cover all major points.",
    "chapter": "Write a chapter-wise summary in markdown. Use a '## ' heading for each chapter or major section found in the text, with bullet points under each.",
    "topic": "Write a topic-wise summary in markdown. Group the content by topic with a '## ' heading per topic and concise bullet points.",
    "simple": "Explain the difficult concepts in this material in very simple language, as if to a beginner. Use short sentences, everyday examples and markdown headings.",
    "revision": "Create quick revision notes in markdown: key definitions, formulas, facts, and a short 'remember this' list per topic. Keep it scannable.",
}


def summarize(db: Session, doc: Document, mode: str) -> str:
    instruction = MODES[mode]
    batches = page_batches(db, doc.id, 30000)
    if len(batches) <= 1:
        text = get_document_text(db, doc.id, 60000)
        return generate_text(f"{instruction}\nMention page numbers like (p. 4) where helpful.\n\nDocument:\n{text}", system=SYSTEM)

    # Long document: summarise each part, then combine (map-reduce).
    notes = []
    for i, batch in enumerate(batches[:12], 1):
        notes.append(generate_text(
            "Make detailed notes of this part of a document. Keep page references like (p. 4).\n\n" + batch, system=SYSTEM))
    combined = "\n\n".join(f"### Part {i}\n{n}" for i, n in enumerate(notes, 1))
    return generate_text(f"{instruction}\nMention page numbers like (p. 4) where helpful.\n\nNotes from the document:\n{combined}", system=SYSTEM)
