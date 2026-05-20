# Auth APIs

POST /api/v1/auth/register
POST /api/v1/auth/login
GET /api/v1/auth/me

# Cheque APIs

POST /api/v1/cheques/process
GET /api/v1/cheques/history
GET /api/v1/cheques/:id

# Account APIs

GET /api/v1/accounts/my
GET /api/v1/accounts/:id/transactions

# OCR APIs

POST /ocr/extract
GET /ocr/health