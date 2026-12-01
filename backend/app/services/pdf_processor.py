import logging
from pathlib import Path

import fitz  # PyMuPDF

from .. import config
from ..utils.errors import AppError

log = logging.getLogger(__name__)


def extract_pages(path: Path) -> list[tuple[int, str]]:
    """Return [(page_number, text)] with 1-based page numbers. Rejects bad, huge or scanned PDFs."""
    try:
        pdf = fitz.open(path)
    except Exception:
        raise AppError(400, "This PDF could not be opened. It may be corrupted.")
    try:
        if pdf.needs_pass:
            raise AppError(400, "This PDF is password protected. Remove the password and upload again.")
        if pdf.page_count == 0:
            raise AppError(422, "This PDF has no pages.")
        if pdf.page_count > config.MAX_PAGES:
            raise AppError(413, f"This PDF has {pdf.page_count} pages. The limit is {config.MAX_PAGES}.")
        pages = [(i + 1, page.get_text("text") or "") for i, page in enumerate(pdf)]
    finally:
        pdf.close()
    total = sum(len(t.strip()) for _, t in pages)
    if total < 100 or total / len(pages) < 30:
        raise AppError(422, "This PDF looks scanned or image-only, so no text could be extracted. "
                            "Upload a text-based PDF (OCR is not supported yet).")
    log.info("Extracted %s pages, %s chars", len(pages), total)
    return pages
