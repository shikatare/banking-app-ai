from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.ocr_service import extract_cheque_data
from app.models.schemas import OCRResponse

router = APIRouter()


@router.post("/extract", response_model=OCRResponse)
async def extract_ocr(file: UploadFile = File(...)):
    """
    Extract cheque data from uploaded image using Tesseract OCR.
    
    - Accepts: JPEG, PNG, TIFF, BMP
    - Returns: structured cheque fields + confidence score
    """
    allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/tiff", "image/bmp"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type {file.content_type} not supported")

    try:
        image_bytes = await file.read()
        if len(image_bytes) == 0:
            raise HTTPException(status_code=400, detail="Empty file uploaded")

        result = extract_cheque_data(image_bytes)
        return result

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR processing failed: {str(e)}")


@router.get("/health")
async def health():
    """Check Tesseract availability."""
    import pytesseract
    try:
        version = pytesseract.get_tesseract_version()
        return {"status": "ok", "tesseract_version": str(version)}
    except Exception as e:
        return {"status": "error", "message": str(e)}