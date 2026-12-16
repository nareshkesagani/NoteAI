
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
from extractor import extract_pdf
from vector_store import rebuild, search

import threading

app = FastAPI()

# Prevent rebuild and search from accessing FAISS simultaneously
index_lock = threading.Lock()


class RebuildRequest(BaseModel):
    chunks: list[dict]


class SearchRequest(BaseModel):
    question: str
    top_k: int = 5
    allowed_ids: list[int] | None = None

@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/extract")
async def extract_document(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    pdf_bytes = await file.read(10 * 1024 * 1024 + 1)

    if len(pdf_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="PDF must be 10 MB or smaller."
        )

    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    try:
        chunks = extract_pdf(pdf_bytes)
        return {"chunks": chunks}

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.post("/rebuild")
def rebuild_index(request: RebuildRequest):
    try:
        with index_lock:
            indexed_count = rebuild(request.chunks)

        return {"indexed": indexed_count}

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Could not rebuild vector index."
        ) from error


@app.post("/search")
def search_index(request: SearchRequest):
    if not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    if request.top_k < 1:
        raise HTTPException(
            status_code=400,
            detail="top_k must be at least 1."
        )

    try:
        with index_lock:
          results = search(
    request.question,
    top_k=request.top_k,
    allowed_ids=request.allowed_ids
)

        return {"hits": results}

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Could not search vector index."
        ) from error
