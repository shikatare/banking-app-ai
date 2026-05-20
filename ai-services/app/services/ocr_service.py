import pytesseract
import re
import time
from PIL import Image
import io
import numpy as np
from app.services.preprocessor import preprocess_cheque_image, image_to_bytes
from app.models.schemas import ExtractedChequeData, OCRResponse


def extract_cheque_data(image_bytes: bytes) -> OCRResponse:
    """
    Main OCR extraction function.
    Returns structured cheque data with confidence score.
    """
    start = time.time()

    # Preprocess image
    processed = preprocess_cheque_image(image_bytes)
    processed_bytes = image_to_bytes(processed)
    pil_image = Image.open(io.BytesIO(processed_bytes))

    # Run Tesseract with optimized config
    # --oem 3: LSTM + legacy engine
    # --psm 6: Assume uniform block of text
    config = "--oem 3 --psm 6 -c tessedit_char_whitelist=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz/-, .:"
    
    raw_text = pytesseract.image_to_string(pil_image, config=config)
    
    # Get confidence data
    data = pytesseract.image_to_data(pil_image, output_type=pytesseract.Output.DICT, config=config)
    
    # Calculate overall confidence (exclude -1 confidence values)
    confidences = [int(c) for c in data["conf"] if int(c) > 0]
    avg_confidence = sum(confidences) / len(confidences) / 100.0 if confidences else 0.0

    # Parse fields from raw text
    extracted = parse_cheque_fields(raw_text)

    duration_ms = int((time.time() - start) * 1000)

    return OCRResponse(
        success=True,
        extractedData=extracted,
        confidence=round(avg_confidence, 3),
        rawText=raw_text,
        durationMs=duration_ms,
    )


def parse_cheque_fields(text: str) -> ExtractedChequeData:
    """
    Parse structured fields from raw OCR text using regex patterns.
    
    NOTE for Cursor: These regex patterns work for standard Indian bank cheques.
    You may need to tune them based on your sample cheque images.
    """
    text_upper = text.upper()

    # Account number: typically 9-18 digits, sometimes with spaces
    account_match = re.search(r"\b(\d{4}\s?\d{4}\s?\d{4,10})\b", text)
    account_number = account_match.group(1).replace(" ", "") if account_match else None

    # IFSC code: 4 letters + 0 + 6 alphanumeric
    ifsc_match = re.search(r"\b([A-Z]{4}0[A-Z0-9]{6})\b", text_upper)
    ifsc_code = ifsc_match.group(1) if ifsc_match else None

    # Amount in numbers: look for ₹ or Rs. followed by digits
    amount_match = re.search(r"(?:₹|Rs\.?\s*)(\d{1,10}(?:[,\d]*)?(?:\.\d{2})?)", text, re.IGNORECASE)
    if not amount_match:
        # Try to find standalone large numbers (likely the amount)
        amount_match = re.search(r"\b(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\b", text)
    amount = None
    if amount_match:
        amount_str = amount_match.group(1).replace(",", "")
        try:
            amount = float(amount_str)
        except ValueError:
            pass

    # Date: DD/MM/YYYY or DD-MM-YYYY
    date_match = re.search(r"\b(\d{2}[\/\-]\d{2}[\/\-]\d{4})\b", text)
    date = date_match.group(1) if date_match else None

    # Cheque number: 6 digit number (usually at top right or bottom)
    cheque_num_match = re.search(r"\b(\d{6})\b", text)
    cheque_number = cheque_num_match.group(1) if cheque_num_match else None

    # MICR code: at bottom of cheque, format: 9 digits block
    micr_match = re.search(r"\b(\d{9})\b", text)
    micr_code = micr_match.group(1) if micr_match else None

    # Payee: after "Pay" keyword
    payee_match = re.search(r"Pay\s+(?:to\s+)?(?:the\s+order\s+of\s+)?([A-Za-z\s]+?)(?:\s+or\s+bearer|\s+only|$)", text, re.IGNORECASE)
    payee_name = payee_match.group(1).strip() if payee_match else None

    return ExtractedChequeData(
        accountNumber=account_number,
        ifscCode=ifsc_code,
        amount=amount,
        date=date,
        payeeName=payee_name,
        chequeNumber=cheque_number,
        micrCode=micr_code,
    )