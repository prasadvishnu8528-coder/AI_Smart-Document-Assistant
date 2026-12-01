"""Smoke tests that need no Gemini key. Run: pytest"""
import os, tempfile
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app)


def _token():
    return client.post("/session").json()["token"]


def test_health():
    assert client.get("/health").status_code == 200


def test_auth_required():
    assert client.get("/documents").status_code == 401


def test_empty_documents_and_stats():
    h = {"X-User-Token": _token()}
    assert client.get("/documents", headers=h).json() == []
    assert client.get("/stats", headers=h).json()["documents"] == 0


def test_rejects_non_pdf():
    h = {"X-User-Token": _token()}
    r = client.post("/upload-pdf", headers=h, files={"file": ("a.txt", b"hello", "text/plain")})
    assert r.status_code == 400


def test_rejects_fake_pdf():
    h = {"X-User-Token": _token()}
    r = client.post("/upload-pdf", headers=h, files={"file": ("a.pdf", b"not a pdf", "application/pdf")})
    assert r.status_code == 400


def test_other_users_document_is_hidden():
    h = {"X-User-Token": _token()}
    assert client.post("/chat", headers=h, json={"document_id": 1, "question": "hi"}).status_code == 404


def test_pyq_import_needs_admin_key():
    assert client.post("/pyq/import", json={"items": [{"exam": "GATE", "year": 2020, "question": "What is x?", "source": "s"}]}).status_code == 403
