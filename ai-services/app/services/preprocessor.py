import cv2
import numpy as np
from PIL import Image
import io


def preprocess_cheque_image(image_bytes: bytes) -> np.ndarray:
    """
    Apply image pre-processing pipeline to maximize OCR accuracy.
    Steps: decode → resize → grayscale → denoise → threshold → deskew
    """
    # Decode image bytes
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        raise ValueError("Could not decode image. Make sure it's a valid image file.")

    # Step 1: Resize to optimal DPI for Tesseract (300 DPI equivalent)
    # Tesseract works best with images at least 300x300
    h, w = img.shape[:2]
    if w < 1200:
        scale = 1200 / w
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

    # Step 2: Convert to grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Step 3: Denoise
    gray = cv2.fastNlMeansDenoising(gray, h=10)

    # Step 4: Adaptive thresholding (handles uneven lighting)
    thresh = cv2.adaptiveThreshold(
        gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2
    )

    # Step 5: Deskew (straighten tilted cheques)
    thresh = _deskew(thresh)

    # Step 6: Morphological operations to clean up noise
    kernel = np.ones((1, 1), np.uint8)
    thresh = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

    return thresh


def _deskew(image: np.ndarray) -> np.ndarray:
    """Detect and correct skew in the image."""
    try:
        coords = np.column_stack(np.where(image > 0))
        if len(coords) < 5:
            return image
        angle = cv2.minAreaRect(coords)[-1]
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle

        # Only correct if skew is significant (> 0.5 degrees)
        if abs(angle) < 0.5:
            return image

        h, w = image.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, angle, 1.0)
        rotated = cv2.warpAffine(image, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        return rotated
    except Exception:
        return image  # Return original if deskew fails


def image_to_bytes(processed: np.ndarray) -> bytes:
    """Convert processed numpy array back to bytes for Tesseract."""
    _, buffer = cv2.imencode(".png", processed)
    return buffer.tobytes()