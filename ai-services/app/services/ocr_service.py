# ============================================================
# SAFE VERSION: ai-services/app/services/ocr_service.py
# This version handles all import errors gracefully.
# If something fails, it tells you EXACTLY what to install.
# ============================================================

import re
import time
import io

# ── Tesseract path — uncomment the line that matches your Mac ──
import pytesseract
# pytesseract.pytesseract.tesseract_cmd = '/usr/local/bin/tesseract'    # Intel Mac
pytesseract.pytesseract.tesseract_cmd = '/opt/homebrew/bin/tesseract'  # M1/M2 Mac

try:
    from PIL import Image
except ImportError:
    raise RuntimeError("Pillow not installed. Run: pip install Pillow")

try:
    import numpy as np
    import cv2
except ImportError:
    raise RuntimeError("OpenCV not installed. Run: pip install opencv-python-headless numpy")


# ── Words → Number converter ─────────────────────────────────
_W = {
    'zero':0,'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,
    'eight':8,'nine':9,'ten':10,'eleven':11,'twelve':12,'thirteen':13,
    'fourteen':14,'fifteen':15,'sixteen':16,'seventeen':17,'eighteen':18,
    'nineteen':19,'twenty':20,'thirty':30,'forty':40,'fifty':50,'sixty':60,
    'seventy':70,'eighty':80,'ninety':90,'hundred':100,'thousand':1000,
    'lakh':100000,'lac':100000,'crore':10000000
}

def _words_to_num(text: str):
    text = re.sub(r'\b(only|rupees?|and|paise)\b', '', text.lower())
    cur = 0; res = 0
    for w in re.split(r'[\s,\-]+', text.strip()):
        if not w or w not in _W: continue
        v = _W[w]
        if v == 100:
            cur = cur * 100 if cur else 100
        elif v >= 1000:
            cur = (cur if cur else 1) * v; res += cur; cur = 0
        else:
            cur += v
    return (res + cur) or None


def extract_cheque_data(image_bytes: bytes):
    """Main OCR function — returns OCRResponse pydantic model."""
    # Import here to get clear error messages if files are missing
    try:
        from app.models.schemas import ExtractedChequeData, OCRResponse
    except ImportError as e:
        raise RuntimeError(f"Cannot import schemas: {e}. Check app/models/schemas.py exists.")

    try:
        from app.services.preprocessor import preprocess_cheque_image, image_to_bytes as img_to_bytes
    except ImportError as e:
        raise RuntimeError(f"Cannot import preprocessor: {e}. Check app/services/preprocessor.py exists.")

    start = time.time()

    # ── Preprocess image ─────────────────────────────────────
    try:
        processed = preprocess_cheque_image(image_bytes)
        proc_bytes = img_to_bytes(processed)
        pil_img = Image.open(io.BytesIO(proc_bytes))
    except Exception as e:
        raise ValueError(f"Image preprocessing failed: {e}")

    # ── Run Tesseract (try 4 configs, keep best) ─────────────
    configs = [
        "--oem 3 --psm 6",
        "--oem 3 --psm 4",
        "--oem 3 --psm 11",
        "--oem 3 --psm 3",
    ]

    best_text = ""
    best_conf = 0.0

    for cfg in configs:
        try:
            txt = pytesseract.image_to_string(pil_img, config=cfg)
            d = pytesseract.image_to_data(pil_img, output_type=pytesseract.Output.DICT, config=cfg)
            confs = [int(c) for c in d["conf"] if str(c).lstrip('-').isdigit() and int(c) > 0]
            avg = sum(confs) / len(confs) / 100.0 if confs else 0.0
            if avg > best_conf:
                best_conf = avg; best_text = txt
        except Exception:
            continue

    extracted = _parse(best_text)
    ms = int((time.time() - start) * 1000)

    return OCRResponse(
        success=True,
        extractedData=extracted,
        confidence=round(best_conf, 3),
        rawText=best_text,
        durationMs=ms,
    )


def _parse(text: str):
    """Parse all cheque fields from raw OCR text."""
    try:
        from app.models.schemas import ExtractedChequeData
    except ImportError:
        raise RuntimeError("Cannot import ExtractedChequeData from app.models.schemas")

    up = text.upper()

    # ── Account number ───────────────────────────────────────
    acct = None
    m = re.search(r'account\s*(?:no|number|num)?[\s:\.]*([A-Z]{0,3}\d{6,18})', text, re.I)
    if m: acct = m.group(1).strip()
    if not acct:
        m = re.search(r'\b(ACC\d{6,15})\b', up)
        if m: acct = m.group(1)
    if not acct:
        m = re.search(r'\b(\d{4}[\s\-]?\d{4}[\s\-]?\d{3,8})\b', text)
        if m: acct = m.group(1).replace(' ','').replace('-','')

    # ── IFSC — fix OCR @ → 0 error ───────────────────────────
    ifsc = None
    m = re.search(r'ifsc[\s:]*([A-Z0-9@]{4}[0O@][A-Z0-9@]{6})', text, re.I)
    if m:
        raw = m.group(1).upper()
        ifsc = raw[:4] + '0' + raw[5:]
    if not ifsc:
        m = re.search(r'\b([A-Z]{4}[0O@][A-Z0-9]{6})\b', up)
        if m:
            raw = m.group(1)
            ifsc = raw[:4] + '0' + raw[5:]

    # ── Amount — try Rs prefix, then words-to-number ─────────
    amount = None
    m = re.search(r'(?:rs\.?|₹|inr)\s*([0-9,]+(?:\.[0-9]{1,2})?)', text, re.I)
    if m:
        try: amount = float(m.group(1).replace(',',''))
        except: pass
    if not amount:
        # Parse from "Twenty Five Thousand Only"
        m = re.search(
            r'rupees?\s*(?:\(in\s+words?\))?\s*:?\s*\n+\s*([A-Za-z][A-Za-z\s]+)',
            text, re.I)
        if not m:
            m = re.search(
                r'((?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|'
                r'one|two|three|four|five|six|seven|eight|nine|ten|eleven|'
                r'twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|'
                r'nineteen|hundred|thousand|lakh|crore)[\w\s]{1,80})',
                text, re.I)
        if m:
            n = _words_to_num(m.group(1))
            if n and n > 0: amount = float(n)
    if not amount:
        # Fallback: standalone numbers excluding cheque number
        cn = re.search(r'cheque\s*no[\s:]*(\d+)', text, re.I)
        cn_str = cn.group(1).lstrip('0') if cn else None
        for n in re.findall(r'\b(\d{3,8})\b', text):
            if cn_str and n.lstrip('0') == cn_str: continue
            try:
                v = float(n.lstrip('0') or '0')
                if 100 <= v <= 10000000: amount = v; break
            except: continue

    # ── Date ─────────────────────────────────────────────────
    date = None
    m = re.search(r'\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})\b', text)
    if m: date = m.group(1)
    if not date:
        m = re.search(r'\b(\d{2}[\/\-]\d{2}[\/\-]\d{2})\b', text)
        if m:
            p = re.split(r'[\/\-]', m.group(1))
            if len(p)==3: date = f"{p[0]}/{p[1]}/20{p[2]}"

    # ── Payee — text is on NEXT line after "Pay to:\n\n" ─────
    payee = None
    m = re.search(r'pay\s+to\s*:?\s*\n+\s*([A-Za-z][A-Za-z0-9\s&\.\-,\']{2,60})', text, re.I)
    if m:
        p = m.group(1).strip().split('\n')[0].strip()
        if len(p) > 3 and p.lower() not in ('or bearer','or order'):
            payee = p
    if not payee:
        m = re.search(r'pay\s+(?:to\s+)?(?:the\s+order\s+of\s+)?([A-Za-z][A-Za-z0-9\s&\.]{3,50}?)(?=\s*\n|\s{4,}|$)', text, re.I)
        if m:
            p = m.group(1).strip()
            if len(p) > 3: payee = p

    # ── Amount in words ──────────────────────────────────────
    aiw = None
    m = re.search(r'rupees?\s*(?:\(in\s+words?\))?\s*:?\s*\n+\s*([A-Za-z][A-Za-z\s]+(?:only|thousand|lakh|crore)[A-Za-z\s]*)', text, re.I)
    if m:
        w = m.group(1).strip().split('\n')[0].strip()
        if len(w) > 5: aiw = w[:120]

    # ── Cheque number ────────────────────────────────────────
    chq = None
    m = re.search(r'cheque\s*no[\s:\.]*(\d{4,8})', text, re.I)
    if m: chq = m.group(1)
    if not chq:
        m = re.search(r'\b(\d{6})\b', text)
        if m: chq = m.group(1)

    # ── MICR ─────────────────────────────────────────────────
    micr = None
    m = re.search(r'micr[\s:]*(\d{9})', text, re.I)
    if m: micr = m.group(1)
    if not micr:
        m = re.search(r'\b(\d{9})\b', text)
        if m: micr = m.group(1)

    # ── Bank name ────────────────────────────────────────────
    bank = None
    for b in ['STATE BANK OF INDIA','SBI','HDFC BANK','ICICI BANK','AXIS BANK',
              'PUNJAB NATIONAL BANK','PNB','BANK OF BARODA','CANARA BANK',
              'UNION BANK','KOTAK','YES BANK','INDUSIND','FEDERAL BANK',
              'BANK OF INDIA','CENTRAL BANK','INDIAN BANK']:
        if b in up: bank = b.title(); break

    return ExtractedChequeData(
        accountNumber=acct, ifscCode=ifsc, amount=amount,
        amountInWords=aiw, date=date, payeeName=payee,
        chequeNumber=chq, micrCode=micr, bankName=bank,
    )