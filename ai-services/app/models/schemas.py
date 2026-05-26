from pydantic import BaseModel
from typing import Any, List, Optional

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

class AgentStep(BaseModel):
    agent: str
    status: str
    message: Optional[str] = None
    data: Optional[Any] = None
    durationMs: Optional[int] = None


class AgentResponse(BaseModel):
    success: bool
    decision: str
    decisionCode: Optional[str] = None
    confidence: float
    extractedData: ExtractedChequeData
    reasoning: Optional[str] = None
    agentSteps: Optional[List[AgentStep]] = None
    rawText: Optional[str] = None
    durationMs: Optional[int] = None
    mode: Optional[str] = "fallback"