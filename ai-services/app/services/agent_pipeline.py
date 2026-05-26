from __future__ import annotations

import os
import time
from datetime import datetime
from typing import Optional

from app.models.schemas import AgentResponse, AgentStep, ExtractedChequeData
from app.services.ocr_service import extract_cheque_data

MIN_OCR_CONFIDENCE = 0.55
MIN_AMOUNT = 1.0
CHEQUE_STALE_DAYS = 90


def _parse_cheque_date(date_str: Optional[str]) -> Optional[datetime]:
    if not date_str:
        return None
    for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(date_str.strip(), fmt)
        except ValueError:
            continue
    return None


def _ocr_agent(image_bytes: bytes):
    steps = []
    start = time.time()
    ocr = extract_cheque_data(image_bytes)
    ms = int((time.time() - start) * 1000)
    steps.append(
        AgentStep(
            agent="OCR",
            status="success",
            message="Fields extracted",
            data={"confidence": ocr.confidence},
            durationMs=ms,
        )
    )
    return ocr.extractedData, ocr.confidence, ocr.rawText or "", ms, steps


def _balance_agent(extracted: ExtractedChequeData, account_id: Optional[str]):
    steps = []
    start = time.time()
    issues = []
    if not extracted.accountNumber:
        issues.append("account number missing")
    if extracted.amount is None or extracted.amount < MIN_AMOUNT:
        issues.append("amount missing or invalid")

    amount = float(extracted.amount or 0)
    if amount > 10_000_000:
        issues.append("amount exceeds limit")

    ok = not issues
    message = (
        f"Amount ₹{amount:,.2f} ready for backend verification"
        if ok
        else f"Issues: {', '.join(issues)}"
    )
    code = "BALANCE_CHECKS_PASSED" if ok else "BALANCE_AGENT_FLAGGED"

    ms = int((time.time() - start) * 1000)
    steps.append(
        AgentStep(
            agent="BALANCE",
            status="success" if ok else "failed",
            message=message,
            data={"code": code, "accountNumber": extracted.accountNumber, "amount": extracted.amount},
            durationMs=ms,
        )
    )
    return ok, message, code, steps


def _decision_agent(extracted: ExtractedChequeData, confidence: float, balance_ok: bool):
    steps = []
    start = time.time()

    if confidence < MIN_OCR_CONFIDENCE:
        decision, code, reason = "NO_PAY", "OCR_LOW_CONFIDENCE", f"Confidence {confidence * 100:.1f}% too low"
    elif not extracted.amount or not extracted.accountNumber or not extracted.date:
        decision, code, reason = "NO_PAY", "MISSING_FIELDS", "Required fields missing"
    elif not balance_ok:
        decision, code, reason = "NO_PAY", "BALANCE_AGENT_FLAGGED", "Balance checks failed"
    else:
        cheque_date = _parse_cheque_date(extracted.date)
        if cheque_date:
            age_days = (datetime.now() - cheque_date).days
            if age_days > CHEQUE_STALE_DAYS:
                decision, code, reason = "NO_PAY", "STALE_CHEQUE", f"Cheque is {age_days} days old"
            elif age_days < -1:
                decision, code, reason = "NO_PAY", "FUTURE_DATED", "Future-dated cheque"
            else:
                decision, code, reason = "PAY", "AGENT_ALL_CHECKS_PASSED", f"Recommend PAY for ₹{extracted.amount:,.2f}"
        else:
            decision, code, reason = "PAY", "AGENT_ALL_CHECKS_PASSED", f"Recommend PAY for ₹{extracted.amount:,.2f}"

    ms = int((time.time() - start) * 1000)
    steps.append(
        AgentStep(
            agent="DECISION",
            status="success",
            message=reason,
            data={"decision": decision, "code": code},
            durationMs=ms,
        )
    )
    return decision, code, reason, steps


def run_agent_pipeline(image_bytes: bytes, account_id: Optional[str] = None) -> AgentResponse:
    pipeline_start = time.time()
    all_steps = []

    extracted, confidence, raw_text, _, ocr_steps = _ocr_agent(image_bytes)
    all_steps.extend(ocr_steps)

    balance_ok, _, _, balance_steps = _balance_agent(extracted, account_id)
    all_steps.extend(balance_steps)

    decision, decision_code, reasoning, decision_steps = _decision_agent(extracted, confidence, balance_ok)
    all_steps.extend(decision_steps)

    return AgentResponse(
        success=True,
        decision=decision,
        decisionCode=decision_code,
        confidence=confidence,
        extractedData=extracted,
        reasoning=reasoning,
        agentSteps=all_steps,
        rawText=raw_text,
        durationMs=int((time.time() - pipeline_start) * 1000),
        mode="crewai" if os.getenv("USE_CREWAI", "").lower() == "true" else "fallback",
    )
