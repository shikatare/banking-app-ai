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