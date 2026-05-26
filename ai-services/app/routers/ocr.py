from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.ocr_service import extract_cheque_data
from app.models.schemas import OCRResponse

router = APIRouter()

ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/tiff", "image/bmp"]


@router.post("/extract", response_model=OCRResponse)
async def extract_ocr(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}")

    try:
        image_bytes = await file.read()
        if len(image_bytes) == 0:
            raise HTTPException(status_code=400, detail="Empty file")

        return extract_cheque_data(image_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR failed: {str(e)}")


@router.get("/health")
async def health():
    import pytesseract
    try:
        version = pytesseract.get_tesseract_version()
        return {"status": "ok", "tesseract_version": str(version)}
    except Exception as e:
        return {"status": "error", "message": str(e)}
