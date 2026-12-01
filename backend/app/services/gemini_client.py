"""The ONLY file that talks to Gemini. Everything else calls these helpers."""
import logging
from typing import Type, TypeVar

import numpy as np
from pydantic import BaseModel

from .. import config
from ..utils.errors import AppError
from ..utils.json_utils import parse_json

log = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)
_client = None


def _get_client():
    global _client
    if _client is None:
        if not config.GEMINI_API_KEY:
            raise AppError(500, "GEMINI_API_KEY is not set. Add it to backend/.env and restart the server.")
        from google import genai
        _client = genai.Client(api_key=config.GEMINI_API_KEY)
    return _client


def generate_text(prompt: str, system: str | None = None, temperature: float = 0.3, json_mode: bool = False) -> str:
    from google.genai import types
    cfg = types.GenerateContentConfig(
        system_instruction=system,
        temperature=temperature,
        response_mime_type="application/json" if json_mode else None,
    )
    try:
        resp = _get_client().models.generate_content(model=config.GEN_MODEL, contents=prompt, config=cfg)
    except AppError:
        raise
    except Exception as e:
        log.exception("Gemini generation failed")
        raise AppError(502, f"AI service error ({e.__class__.__name__}). Check your API key, model name and quota.")
    text = (resp.text or "").strip()
    if not text:
        raise AppError(502, "The AI returned an empty response. Please try again.")
    return text


def generate_json(prompt: str, model_cls: Type[T], system: str | None = None, retries: int = 1) -> T:
    """Ask for JSON, validate it with Pydantic, retry once. Never guess if it stays invalid."""
    for attempt in range(retries + 1):
        text = generate_text(prompt, system=system, temperature=0.4, json_mode=True)
        try:
            return model_cls.model_validate(parse_json(text))
        except ValueError as e:  # JSONDecodeError and pydantic ValidationError both subclass ValueError
            log.warning("Invalid AI JSON (attempt %s): %s", attempt + 1, str(e)[:300])
    raise AppError(502, "The AI returned an invalid response format. Please try again.")


def embed(texts: list[str], task: str) -> np.ndarray:
    """Return L2-normalised embeddings, shape (len(texts), dim)."""
    from google.genai import types
    out: list[list[float]] = []
    for i in range(0, len(texts), 50):
        batch = texts[i:i + 50]
        try:
            resp = _get_client().models.embed_content(
                model=config.EMBED_MODEL, contents=batch, config=types.EmbedContentConfig(task_type=task))
        except AppError:
            raise
        except Exception as e:
            log.exception("Gemini embedding failed")
            raise AppError(502, f"Embedding service error ({e.__class__.__name__}). Check your API key and quota.")
        out.extend(list(e.values) for e in resp.embeddings)
    arr = np.array(out, dtype=np.float32)
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    norms[norms == 0] = 1
    return arr / norms
