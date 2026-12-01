import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import config
from .database import Base, engine
from .routes import chat, documents, exam, mcq, pyq, quiz, session, summarize
from .utils.errors import AppError
from .utils.logging_setup import setup_logging

setup_logging()
log = logging.getLogger("app")

Base.metadata.create_all(engine)
app = FastAPI(title="AI Smart Document Assistant", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppError)
async def app_error_handler(_: Request, exc: AppError):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    parts = [f"{'.'.join(str(x) for x in e['loc'][1:])}: {e['msg']}" for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": "Invalid request - " + "; ".join(parts)})


@app.exception_handler(Exception)
async def unhandled(_: Request, exc: Exception):
    log.exception("Unhandled error")
    return JSONResponse(status_code=500, content={"detail": "Something went wrong on the server. Check the server logs."})


@app.get("/health")
def health():
    return {"status": "ok", "gemini_key_configured": bool(config.GEMINI_API_KEY)}


for r in (session, documents, chat, summarize, exam, pyq, mcq, quiz):
    app.include_router(r.router)
