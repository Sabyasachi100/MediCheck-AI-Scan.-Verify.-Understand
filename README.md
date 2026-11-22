# MediCheck AI — Intelligent Medicine Verification and Safety Assistant

> **Tagline:** *Scan. Verify. Understand.*  
> **Academic Project:** University-Level Full-Stack AI Healthcare Technology Platform  
> **Tech Stack:** Next.js 16 (App Router) + TypeScript + Tailwind CSS + FastAPI + SQLAlchemy + OpenCV + Tesseract OCR + RAG Engine

---

## 1. Executive Summary & Problem Statement

Substandard, degraded, expired, and visually inconsistent medicine packaging presents significant health risks globally. Patients, caregivers, and rural clinics often struggle to decipher embossed batch codes, faint expiration dates, and complex active ingredient schedules on pharmaceutical packaging.

**MediCheck AI** is a production-style healthcare intelligence platform that bridges this gap by combining **Computer Vision**, **Modular Optical Character Recognition (OCR)**, **Automated Packaging Integrity Screening**, and **Retrieval-Augmented Generation (RAG)** grounded in official pharmacopeial reference monographs.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph FrontendLayer ["Client Layer (Next.js 16 App Router + Tailwind CSS)"]
        UI["Healthcare SaaS Dashboard (#123047 Navy, #20B8A6 Teal)"]
        ScanUI["Medicine Scanner Studio (Webcam / Upload / Multi-Angle)"]
        HistUI["Scan History & Audit Trail"]
        ExpUI["Medicine Reference Explorer (CDSCO Standards)"]
        ChatUI["RAG AI Medicine Assistant"]
        AdminUI["Reference & System Administration"]
    end

    subgraph APILayer ["FastAPI REST Gateway (Port 8000)"]
        AuthMiddleware["JWT Authentication & Role-Based Access Control"]
        Validation["Pydantic v2 Request & Response Schemas"]
        RateLimiter["Security Headers & Rate Limiting"]
    end

    subgraph AIPipelines ["AI & Computer Vision Core"]
        CVPreprocess["OpenCV Preprocessing (CLAHE, Bilateral Filter, Laplacian Blur Variance)"]
        OCREngine["Modular OCR Engine (Tesseract / Regex Pattern Extractor)"]
        ExpiryClassifier["Expiry & Manufacturing Date Evaluator"]
        RecognitionEngine["Multi-Factor Candidate Ranker & Matcher"]
        AnomalyEngine["Packaging Integrity & Anomaly Screening Engine"]
        RAGAssistant["RAG AI Clinical Assistant (Pharmacopeial Grounding)"]
    end

    subgraph DataLayer ["Data & Storage Layer"]
        DB[(SQLAlchemy ORM — SQLite / PostgreSQL + pgvector)]
        FileStore["Secure Image File Storage (Uploads & Preprocessed)"]
        RefData["Official Indian Pharmacopoeia & CDSCO Gazette Catalog"]
    end

    FrontendLayer --> APILayer
    APILayer --> AIPipelines
    AIPipelines --> DataLayer
    APILayer --> DataLayer
```

---

## 3. Four Core AI & Computer Vision Modules

### 1. AI Medicine Recognition Module
* **Multi-Factor Matching Engine:** Extracts brand names, active pharmaceutical ingredients (APIs), strengths (e.g., `650 mg`, `625 mg`), dosage forms (Tablets, Capsules, Syrups), and registered manufacturers.
* **Evidence Breakdown:** Evaluates candidates and presents match confidence alongside specific visual and textual evidence.
* **Candidate Ranking:** Ranks top matching pharmaceutical products with fallback candidate options and manual user correction capabilities.

### 2. OCR and Expiry Extraction Module
* **OpenCV Preprocessing:** Applies Contrast Limited Adaptive Histogram Equalization (CLAHE) and bilateral filtering to enhance faint text embossed on metallic or blister foils. Calculates Laplacian variance sharpness scores (`score > 80.0` satisfies sharpness threshold).
* **Statutory Field Extraction:** Robust regular expressions identify:
  * Batch / Lot Numbers (`B.No.`, `Batch`, `Lot`)
  * Expiry Dates (`EXP`, `USE BEFORE`, `BEST BEFORE`)
  * Manufacturing Dates (`MFG`, `MANUFACTURED`)
  * Maximum Retail Price (`M.R.P.`, `Rs.`, `INR`)
* **Expiry Classification:** Classifies medicines into `Valid`, `Expiring Soon` (within configurable warning threshold, default 60 days), `Expired`, or `Unknown`.

### 3. Packaging Integrity and Anomaly Screening Engine
* **Statutory Check Evaluation:** Screens for the presence of mandatory packaging elements according to Rule 96 of the Drugs & Cosmetics Rules:
  * Presence of Batch / Lot imprint
  * Presence of Expiry date
  * Presence of Manufacturing date
  * Declared strength consistency
  * Registered corporate manufacturer match
  * Image clarity & legibility check
* **Screening Categories:**
  1. `No obvious inconsistency detected`
  2. `Potential inconsistency detected`
  3. `Manual verification recommended`
  4. `Insufficient information`
* **Safety Disclaimer:** Explicitly documented that visual screening does not certify chemical composition or definitive authentication.

### 4. RAG-Based AI Medicine Information Assistant
* **Retrieval Pipeline:** Matches the active scan or selected medicine monograph, retrieves official indication and precaution documents, and synthesizes structured answers.
* **Clinical Safety Guardrails:** Strictly programmed to refuse prescribing medications, altering dosages, or diagnosing medical conditions. Disclaims that advice cannot replace licensed healthcare professionals.
* **Source Citations:** Every response directly cites retrieved pharmacopeial documents (e.g. *Indian Pharmacopoeia Monograph*, *National Formulary of India*).
* **Provider Flexibility:** Defaults to a zero-API-key local deterministic RAG synthesizer, with seamless environment variable toggles for Google Gemini API or OpenAI GPT-4o.

---

## 4. Technology Stack

| Component | Technology | Role |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router) | Client application & SSR pages |
| **Language** | TypeScript | Type safety across entire UI |
| **Styling & Design** | Tailwind CSS + Custom Tokens | Healthcare SaaS UI (`#123047` Navy, `#20B8A6` Teal) |
| **Data Visualization** | Recharts | 7-day activity charts & expiry distributions |
| **Icons** | Lucide React | Clean medical and navigation iconography |
| **Backend Framework**| FastAPI (Python 3.11+) | High-performance asynchronous REST API |
| **ORM & Database** | SQLAlchemy 2.0 + SQLite / Postgres | Relational data persistence & migrations |
| **Database Migrations**| Alembic | Production-style database version control |
| **Computer Vision** | OpenCV + Pillow | Contrast enhancement, denoising, blur scoring |
| **OCR Engines** | Tesseract OCR + Heuristic Parser | Text extraction from blister foils and packages |
| **Security & Auth** | PyJWT + Bcrypt | JSON Web Token authentication & password hashing |

---

## 5. Repository Structure

```
medicheck-ai/
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   ├── cv/                 # OpenCV preprocessor & blur scoring
│   │   │   ├── ocr/                # Tesseract engine, regex field extractor, expiry classifier
│   │   │   ├── recognition/        # Multi-factor medicine candidate matcher
│   │   │   ├── anomaly/            # Packaging integrity screening engine
│   │   │   └── assistant/          # RAG service and LLM provider abstraction
│   │   ├── api/
│   │   │   ├── deps.py             # Auth dependencies & role guards
│   │   │   └── v1/                 # Endpoints (auth, medicines, scans, ocr, screening, reports, admin)
│   │   ├── core/                   # Settings, database session, password hashing, db seeder
│   │   ├── models/                 # SQLAlchemy ORM models (User, Medicine, Scan, OCR, Screening, Chat)
│   │   ├── schemas/                # Pydantic v2 validation models
│   │   └── main.py                 # FastAPI application entrypoint & static mounts
│   ├── migrations/                 # Alembic environment and version scripts
│   ├── tests/                      # Comprehensive backend test runner
│   ├── alembic.ini
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── dashboard/page.tsx      # Analytical KPI dashboard & activity charts
│   │   ├── scan/page.tsx           # Packaging scanner (upload, webcam, demo packages)
│   │   ├── scan/[scanId]/page.tsx  # 2-column report (images, OCR edit, screening audit, monograph, AI)
│   │   ├── history/page.tsx        # Searchable scan history with filters
│   │   ├── medicines/page.tsx      # Medicine Reference Explorer with CDSCO standards
│   │   ├── assistant/page.tsx      # RAG-based AI Clinical Assistant with chat sessions
│   │   ├── reports/page.tsx        # Detailed pharmaceutical analytics & pie charts
│   │   ├── settings/page.tsx       # Profile, password, OCR tuning, AI provider config
│   │   ├── admin/page.tsx          # Reference data management (add/delete medicines)
│   │   ├── login/page.tsx          # Authentication page with 1-click test buttons
│   │   └── globals.css             # Healthcare SaaS theme tokens
│   ├── components/                 # Sidebar, Header, StatusBadge, MetricCard
│   ├── lib/                        # API client and AuthContext provider
│   └── package.json
├── data/
│   ├── demo/                       # Demo packaging assets
│   ├── reference/medicines.json    # Seeded official pharmacopeial medicine records
│   └── uploads/                    # User uploaded and processed packaging imagery
├── docker/
│   ├── Dockerfile.backend
│   └── Dockerfile.frontend
├── docker-compose.yml
├── run_backend.bat / .ps1          # 1-click backend launcher
├── run_frontend.bat / .ps1         # 1-click frontend launcher
├── run_all.bat / .ps1              # Simultaneous dual-service launcher
├── .env.example
└── README.md
```

---

## 6. Pre-Configured Demo Accounts & Scenarios

For rapid academic demonstration and evaluation, the database auto-initializes with pre-seeded test accounts and scenarios:

### Test User Accounts
| Role | Email | Password | Access Privileges |
| :--- | :--- | :--- | :--- |
| **Researcher / User** | `demo@medicheck.ai` | `Demo@123` | Scans, History, Reference Explorer, AI Assistant |
| **Doctor / Administrator** | `admin@medicheck.ai` | `Admin@123` | All features + Reference Monograph Management |

*(Note: Both accounts can also be activated with 1 click directly from the Login page or Settings page).*

### Pre-Seeded Pharmaceutical Scenarios (1-Click Test in `/scan`)
1. **Dolo 650 Blister:** Authentic Paracetamol 650mg manufactured by Micro Labs Ltd. Status: *Valid Shelf Life* & *No Inconsistency Detected*.
2. **Augmentin 625 Duo:** Amoxicillin & Clavulanic Acid formulation manufactured by GSK. Status: *Expiring Soon (< 30 days remaining)*.
3. **Azithral 500 (Suspected Inconsistency):** Azithromycin 500mg package where the statutory batch imprint is missing and manufacturer entity name deviates from authorized corporate registry. Status: *Potential Inconsistency Detected*.
4. **Pan 40 (Expired Sample):** Pantoprazole 40mg gastro-resistant tablets with a past expiration date (01/2024). Status: *Expired*.

---

## 7. Installation & Quick Start (Windows)

### Prerequisites
- Python 3.11, 3.12, or 3.14
- Node.js 18+ and npm

### Method 1: Instant 1-Click Launch (Recommended)
Simply double-click `run_all.bat` (or right-click `run_all.ps1` and select *Run with PowerShell*).
This will automatically:
1. Launch the FastAPI backend on `http://localhost:8000`
2. Auto-initialize and seed the SQLite database (`medicheck.db`)
3. Launch the Next.js frontend on `http://localhost:3000`

### Method 2: Manual Step-by-Step Terminal Launch

#### Step 1: Start Backend
```powershell
# Set python path and run uvicorn
$env:PYTHONPATH = "backend"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
* Backend API root: `http://localhost:8000/`
* Interactive Swagger Documentation: `http://localhost:8000/docs`

#### Step 2: Start Frontend
```powershell
cd frontend
npm run dev -- --webpack -p 3000
```
* Frontend Dashboard: `http://localhost:3000/`

---

## 8. Docker Deployment

To launch the full stack with PostgreSQL (pgvector) using Docker Compose:

```bash
docker-compose up --build
```

Services started:
- `backend`: FastAPI on port `8000`
- `frontend`: Next.js on port `3000`
- `postgres`: PostgreSQL 16 with pgvector on port `5432`

---

## 9. Running Backend Automated Tests

To execute the backend verification test suite:

```powershell
$env:PYTHONPATH = "backend;backend/tests"
python backend/tests/run_tests.py
```

### Verified Test Cases:
* `[PASS] Auth Login & Token Generation`
* `[PASS] Medicines List & Detail Retrieval`
* `[PASS] OCR Field Extractor (Batch/Exp/Mfg/Strength)`
* `[PASS] Expiry Classifier (Valid/Expiring/Expired)`
* `[PASS] Packaging Anomaly Screening Engine`
* `[PASS] End-to-End Scan Creation Pipeline`
* `[PASS] RAG AI Assistant Query & Source Grounding`
* `[PASS] Reports & Analytics Dashboard Stats`

---

## 10. Medical Safety & Regulatory Compliance

> **IMPORTANT NOTICE:**  
> MediCheck AI is designed for academic demonstration and decision support. 
> Visual computer vision screening checks packaging consistency against pharmacopeial records and **does not perform chemical spectroscopy or replace laboratory drug testing**. 
> MediCheck AI **never prescribes medications, modifies dosages, or provides clinical diagnosis**. Patients must always consult a licensed medical practitioner or pharmacist for therapeutic decisions.
