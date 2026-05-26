# System Architecture

## Tier 1 — Presentation Layer
React 18 + Vite + Tailwind CSS
Port: 3000

## Tier 2 — Application Layer
Node.js + Express
Port: 5000

## Tier 3 — Data + AI Layer
MongoDB: 27017
FastAPI OCR Service: 8000

Frontend communicates ONLY with backend.
Backend communicates with AI service and MongoDB.
## Request Flow

1. User uploads cheque from React dashboard.
2. Backend receives image using Multer.
3. Backend forwards image to FastAPI OCR service.
4. OCR service extracts cheque fields.
5. Decision engine validates:
   - account existence
   - available balance
   - cheque amount
6. Agent pipeline generates PAY / NO_PAY decision.
7. Lien amount is reserved in account.
8. Result is stored in MongoDB.
9. Frontend displays decision, confidence, and audit trail.