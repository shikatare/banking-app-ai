# ai-services/app/services/preprocessor.py
import io
import logging
import cv2
import numpy as np
from PIL import Image
logger = logging.getLogger(__name__)
_CV2_AVAILABLE = True
try:
    import cv2
    import numpy as np
    _CV2_AVAILABLE = True
except ImportError:
    _CV2_AVAILABLE = False
    logger.warning("OpenCV not available - using PIL fallback")
def preprocess_cheque_image(image_bytes: bytes):
    """Preprocess cheque image. Falls back to PIL-only if OpenCV unavailable."""
    if not _CV2_AVAILABLE:
        img = Image.open(io.BytesIO(image_bytes)).convert('L')
        w, h = img.size
        if w < 1800:
            img = img.resize((1800, int(h * 1800 / w)), Image.LANCZOS)
        return np.array(img)
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image. Use JPEG, PNG, TIFF, or BMP.")
    h, w = img.shape[:2]
    if w < 1800:
        scale = 1800 / w
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    denoised = cv2.fastNlMeansDenoising(gray, h=10)
    thresh = cv2.adaptiveThreshold(
        denoised, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        15, 8
    )
    thresh = _deskew(thresh)
    return thresh
def _deskew(image):
    """Correct image skew."""
    try:
        coords = np.column_stack(np.where(image > 0))
        if len(coords) < 10:
            return image
        angle = cv2.minAreaRect(coords)[-1]
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle
        if abs(angle) < 0.5 or abs(angle) > 45:
            return image
        h, w = image.shape[:2]
        M = cv2.getRotationMatrix2D((w // 2, h // 2), angle, 1.0)
        return cv2.warpAffine(
            image, M, (w, h),
            flags=cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_REPLICATE
        )
    except Exception as e:
        logger.warning(f"Deskew failed: {e}")
        return image
def image_to_bytes(processed) -> bytes:
    """Convert numpy array to PNG bytes."""
    try:
        _, buf = cv2.imencode('.png', processed)
        return buf.tobytes()
    except Exception:
        img = Image.fromarray(processed)
        buf = io.BytesIO()
        img.save(buf, format='PNG')
        return buf.getvalue()
