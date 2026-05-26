from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import agents, ocr
import os

app = FastAPI(
    title="Cheque Processing Service",
    description="Agentic AI and OCR pipeline for cheque processing",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5000", "http://backend:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ocr.router, prefix="/ocr", tags=["OCR"])
app.include_router(agents.router, prefix="/agents", tags=["Agents"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "cheque-ai-service"}