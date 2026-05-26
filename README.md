# AI-Powered Cheque Processing Platform

## Overview
An AI-powered cheque processing platform that automates cheque verification using OCR, agentic AI workflows, and banking validation logic.

The system extracts cheque details, verifies balances, applies lien logic, and generates intelligent PAY / NO_PAY decisions through a multi-service architecture using React, Node.js, FastAPI, and MongoDB.

## Features
- JWT authentication
- OCR-based cheque extraction
- Agentic AI processing pipeline
- PAY / NO_PAY decision engine
- Balance verification
- Lien placement
- React dashboard
- Transaction history
- Processing statistics
- MongoDB persistence
- FastAPI AI microservice
- Docker-based MongoDB setup

## Tech Stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- AI Service: FastAPI + Python
- Database: MongoDB
- OCR Engine: Tesseract OCR
- Authentication: JWT
- Containerization: Docker

## System Architecture
Frontend (React Dashboard)
↓
Backend API (Express.js)
↓
AI OCR Service (FastAPI)
↓
Decision Engine + Agent Pipeline
↓
MongoDB

## Folder Structure
## Folder Structure

banking-app/
├── backend/
├── frontend/
├── ai-services/
├── docs/
├── screenshots/
└── README.md


## Setup Instructions
## Backend

cd backend
npm install
node server.js

## Frontend

cd frontend
npm install
npm run dev

## AI Service

cd ai-services
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000


## Demo Credentials
Email: demo@cheque.ai
Password: demo123

## API Overview
## API Overview

### Authentication APIs
- POST /api/v1/auth/register
- POST /api/v1/auth/login
- GET /api/v1/auth/me

### Cheque APIs
- POST /api/v1/cheques/process
- GET /api/v1/cheques/history
- GET /api/v1/cheques/:id
- GET /api/v1/cheques/stats

### Account APIs
- GET /api/v1/accounts/my
- GET /api/v1/accounts/:id/transactions
- GET /api/v1/accounts/:id/liens

### OCR APIs
- POST /ocr/extract
- GET /ocr/health

### Agent APIs
- POST /agents/process
- GET /health

## Agentic AI Workflow
## Agentic AI Workflow

The system supports an agentic AI pipeline for intelligent cheque verification.

### Processing Steps

1. OCR Agent
   - Extracts cheque details from uploaded image.

2. Balance Agent
   - Validates account balance and available funds.

3. Decision Agent
   - Generates PAY / NO_PAY decision.

4. Audit Trail Generation
   - Stores processing steps and reasoning in MongoDB.

## Screenshots
## Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Cheque Processing
![Cheque Processing](screenshots/approvedcheque.png)

### History
![History](screenshots/history.png)

## Future Enhancements
- Signature verification
- Fraud detection
- Real CrewAI integration
- Cloud deployment
- CI/CD pipelines
- Advanced banking analytics