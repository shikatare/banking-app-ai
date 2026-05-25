from pydantic import BaseModel
from typing import Optional

class ExtractedChequeData(BaseModel):
    accountNumber: Optional[str] = None
    ifscCode: Optional[str] = None
    amount: Optional[float] = None
    amountInWords: Optional[str] = None
    date: Optional[str] = None
    payeeName: Optional[str] = None
    drawerName: Optional[str] = None
    micrCode: Optional[str] = None
    chequeNumber: Optional[str] = None
    bankName: Optional[str] = None

class OCRResponse(BaseModel):
    success: bool
    extractedData: ExtractedChequeData
    confidence: float
    rawText: Optional[str] = None
    durationMs: Optional[int] = None

class AgentResponse(BaseModel):
    success: bool
    decision: str
    confidence: float
    extractedData: ExtractedChequeData
    reasoning: Optional[str] = None