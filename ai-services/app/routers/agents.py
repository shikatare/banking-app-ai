from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.models.schemas import AgentResponse
from app.services.agent_pipeline import run_agent_pipeline

router = APIRouter()

ALLOWED_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/tiff", "image/bmp"}


@router.post("/process", response_model=AgentResponse)
async def process_with_agents(
    file: UploadFile = File(...),
    account_id: Optional[str] = Form(None),
):
    content_type = (file.content_type or "").lower()
    if content_type and content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}")

    try:
        image_bytes = await file.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Empty file")

        acct_id = account_id if account_id and account_id not in ("undefined", "null", "") else None
        return run_agent_pipeline(image_bytes, acct_id)
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Agent pipeline failed: {exc}") from exc


@router.get("/health")
async def agents_health():
    return {"status": "ok", "service": "cheque-agent-pipeline", "mode": "fallback"}
