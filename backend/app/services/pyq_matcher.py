"""Matches questions found in the PDF against the VERIFIED pyq table only. Nothing is ever invented."""
import re

import numpy as np
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import config
from ..models import PYQ, Document
from ..schemas import ExtractedQuestions
from .doc_text import page_batches
from .gemini_client import embed, generate_json

NO_MATCH = "No verified PYQ match found."


def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def _extract_questions(db: Session, doc: Document) -> list[dict]:
    found: list[dict] = []
    for batch in page_batches(db, doc.id, 30000)[:6]:
        prompt = f"""Extract the questions that are explicitly written in the text below (exercise questions, MCQs, problems).
Copy each question VERBATIM; do not write new questions. Include the page number. Maximum 40 questions.
If there are none, return an empty list.
Return JSON only: {{"questions": [{{"question": "...", "page": 1}}]}}

Text:
{batch}"""
        out = generate_json(prompt, ExtractedQuestions, system="You copy questions exactly as written. You never invent text.")
        found.extend(q.model_dump() for q in out.questions if len(q.question.strip()) > 10)
    seen, unique = set(), []
    for q in found:
        key = _norm(q["question"])
        if key not in seen:
            seen.add(key)
            unique.append(q)
    return unique[:100]


def match_pyq(db: Session, doc: Document, exam: str | None) -> dict:
    query = db.query(PYQ)
    if exam and exam.strip():
        query = query.filter(func.lower(PYQ.exam) == exam.strip().lower())
    pyqs = query.all()
    questions = _extract_questions(db, doc)
    base = {"extracted_count": len(questions), "pyq_database_size": len(pyqs), "no_match_label": NO_MATCH}

    if not questions:
        return {**base, "results": [], "message": "No questions were found in this document to compare."}

    results = [{"question": q["question"], "page": q["page"], "matches": [], "status": NO_MATCH} for q in questions]
    if not pyqs:
        return {**base, "results": results,
                "message": "The verified PYQ database has no entries for this selection, so nothing can be matched."}

    exact_lookup = {_norm(p.question): p for p in pyqs}
    with_vec = [p for p in pyqs if p.embedding]
    sims = None
    if with_vec:
        qvecs = embed([q["question"] for q in questions], "SEMANTIC_SIMILARITY")
        pmat = np.array([p.embedding for p in with_vec], dtype=np.float32)
        sims = qvecs @ pmat.T

    def _entry(p: PYQ, kind: str, score: float) -> dict:
        return {"match_type": kind, "similarity": round(score, 3), "exam": p.exam, "year": p.year,
                "question": p.question, "source": p.source}

    for i, res in enumerate(results):
        used = set()
        exact = exact_lookup.get(_norm(res["question"]))
        if exact:
            res["matches"].append(_entry(exact, "exact", 1.0))
            used.add(exact.id)
        if sims is not None:
            for j in np.argsort(-sims[i])[:3]:
                if sims[i][j] >= config.PYQ_SEMANTIC_THRESHOLD and with_vec[j].id not in used:
                    res["matches"].append(_entry(with_vec[j], "similar", float(sims[i][j])))
        if res["matches"]:
            res["status"] = "Verified match found"
    matched = sum(1 for r in results if r["matches"])
    return {**base, "results": results, "message": f"{matched} of {len(results)} questions have a verified PYQ match."}
