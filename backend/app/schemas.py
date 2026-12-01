from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

# ---------- API responses ----------
class SessionOut(BaseModel):
    token: str


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    filename: str
    page_count: int
    char_count: int
    status: str
    created_at: datetime


class PagePreview(BaseModel):
    page_number: int
    char_count: int
    preview: str


class DocumentDetail(DocumentOut):
    pages: list[PagePreview]


class ChatResponse(BaseModel):
    found: bool
    answer: str
    pages: list[int]


# ---------- API requests ----------
class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatRequest(BaseModel):
    document_id: int
    question: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=20)


class SummarizeRequest(BaseModel):
    document_id: int
    mode: Literal["full", "chapter", "topic", "simple", "revision"] = "full"


class AnalyzeExamRequest(BaseModel):
    document_id: int
    exam: str = Field(min_length=1, max_length=100)


class MatchPYQRequest(BaseModel):
    document_id: int
    exam: Optional[str] = Field(default=None, max_length=100)


class MCQRequest(BaseModel):
    document_id: int
    count: int = Field(default=5, ge=1, le=20)
    difficulty: Literal["easy", "medium", "hard", "mixed"] = "mixed"
    topic: Optional[str] = Field(default=None, max_length=200)


class QuizRequest(BaseModel):
    document_id: int
    count: int = Field(default=10, ge=1, le=30)
    difficulty: Literal["easy", "medium", "hard", "mixed"] = "mixed"


class QuizSubmit(BaseModel):
    answers: list[Optional[int]]


class PYQImportItem(BaseModel):
    exam: str = Field(min_length=1, max_length=100)
    year: int = Field(ge=1950, le=2100)
    question: str = Field(min_length=5)
    source: str = Field(min_length=1, max_length=300)


class PYQImport(BaseModel):
    items: list[PYQImportItem] = Field(min_length=1, max_length=2000)


# ---------- Shapes we ask the AI to return (validated, never trusted blindly) ----------
class MCQItem(BaseModel):
    question: str
    options: list[str]
    correct_index: int
    explanation: str
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    page: Optional[int] = None

    @field_validator("difficulty", mode="before")
    @classmethod
    def _diff(cls, v):
        v = str(v).strip().lower()
        return {"difficult": "hard", "moderate": "medium"}.get(v, v)

    @field_validator("options")
    @classmethod
    def _four_options(cls, v):
        if len(v) != 4 or len({o.strip().lower() for o in v}) != 4:
            raise ValueError("exactly 4 distinct options required")
        return v

    @field_validator("correct_index")
    @classmethod
    def _idx(cls, v):
        if not 0 <= v <= 3:
            raise ValueError("correct_index must be 0-3")
        return v


class MCQBatch(BaseModel):
    questions: list[MCQItem]


class ChatLLM(BaseModel):
    found: bool
    answer: str
    pages: list[int] = []


Priority = Literal["high", "medium", "low"]


class _Prio(BaseModel):
    @field_validator("priority", mode="before", check_fields=False)
    @classmethod
    def _lower(cls, v):
        return str(v).strip().lower()


class ExamTopic(_Prio):
    topic: str
    priority: Priority
    reason: str
    pages: list[int] = []


class ExamConcept(BaseModel):
    concept: str
    explanation: str
    pages: list[int] = []


class ExamQuestion(_Prio):
    question: str
    difficulty: str = "medium"
    priority: Priority = "medium"
    pages: list[int] = []


class ExamAnalysisLLM(BaseModel):
    confidence_note: str = ""
    topics: list[ExamTopic]
    important_concepts: list[ExamConcept]
    important_questions: list[ExamQuestion]
    suggested_mcqs: list[MCQItem] = []
    practice_questions: list[str] = []


class ExtractedQuestion(BaseModel):
    question: str
    page: Optional[int] = None


class ExtractedQuestions(BaseModel):
    questions: list[ExtractedQuestion]
