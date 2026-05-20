"""
AI Service Tests
Run: pytest tests/ -v
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.ocr_service import parse_cheque_fields

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_ocr_health():
    response = client.get("/ocr/health")
    assert response.status_code == 200


def test_parse_account_number():
    """Test regex extraction of account number from OCR text"""
    text = "Account No: 1234 5678 9012 3456\nPay to: Ravi Kumar\nAmount: Rs. 15,000"
    result = parse_cheque_fields(text)
    assert result.accountNumber is not None
    assert "123456789012" in result.accountNumber.replace(" ", "")


def test_parse_amount():
    """Test amount extraction"""
    text = "Pay Rs. 25,000.00 only\nDate: 15/01/2026"
    result = parse_cheque_fields(text)
    assert result.amount == 25000.0


def test_parse_date():
    """Test date extraction"""
    text = "Date: 15/01/2026\nAccount: 123456789"
    result = parse_cheque_fields(text)
    assert result.date == "15/01/2026"


def test_parse_ifsc():
    """Test IFSC code extraction"""
    text = "IFSC: SBIN0001234\nAmount: Rs. 5000"
    result = parse_cheque_fields(text)
    assert result.ifscCode == "SBIN0001234"


def test_empty_image_upload():
    """Test that empty file is rejected"""
    response = client.post(
        "/ocr/extract",
        files={"file": ("test.jpg", b"", "image/jpeg")},
    )
    assert response.status_code in [400, 500]  # Should fail gracefully


def test_wrong_file_type():
    """Test that non-image files are rejected"""
    response = client.post(
        "/ocr/extract",
        files={"file": ("test.pdf", b"fake content", "application/pdf")},
    )
    assert response.status_code == 400
