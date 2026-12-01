from sqlalchemy.orm import Session

from ..models import Document
from ..schemas import ExamAnalysisLLM
from .doc_text import get_document_text
from .gemini_client import generate_json

DISCLAIMER = ("Relevance and priority are AI estimates based on the document and general knowledge of the exam pattern. "
              "They are NOT confirmed previous-year questions. Use the PYQ Matcher to check against verified PYQs.")

SYSTEM = ("You are an exam-preparation analyst. Judge relevance only for topics actually present in the document. "
          "Never claim a question appeared in a past exam. If you are unsure about the exam's exact syllabus, say so in confidence_note.")


def analyze_exam(db: Session, doc: Document, exam: str) -> dict:
    text = get_document_text(db, doc.id, 60000)
    prompt = f"""Target examination: {exam}

Analyse the study material below for this exam, using your knowledge of its general syllabus and pattern.
Produce:
- topics: every important topic in the document with priority "high", "medium" or "low", a one-line reason (how it relates to the {exam} syllabus), and page numbers.
- important_concepts: key concepts with a simple explanation and pages.
- important_questions: likely exam-style questions based on the material, with difficulty and priority and pages.
- suggested_mcqs: 5 MCQs (exactly 4 distinct options each, correct_index 0-3, explanation, difficulty easy|medium|hard, page).
- practice_questions: 5 descriptive practice questions (strings).
- confidence_note: one sentence on how well you know this exam's syllabus/pattern and any limits.

Return JSON only with keys: confidence_note, topics, important_concepts, important_questions, suggested_mcqs, practice_questions.
topics items: {{"topic","priority","reason","pages":[int]}}; important_concepts items: {{"concept","explanation","pages":[int]}};
important_questions items: {{"question","difficulty","priority","pages":[int]}}.

Material:
{text}"""
    result = generate_json(prompt, ExamAnalysisLLM, system=SYSTEM)
    data = result.model_dump()
    data["exam"] = exam
    data["disclaimer"] = DISCLAIMER
    return data
