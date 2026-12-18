# Finoryx | AI-Powered Financial Intelligence & Fraud Analytics

**Finoryx** is a full-stack financial transaction processing, fraud monitoring, business analytics, and reporting demonstration platform built with **Java 17**, **Spring Boot 3.2.5**, **Apache Kafka**, **Python FastAPI**, **Scikit-learn**, and **React 19 + TypeScript**.

> **Important Notice**: Finoryx currently operates in a simulated ledger environment for demonstration and engineering evaluation. Integration with live banking rails and real-time payment networks is planned as a future implementation.

---

## 1. Project Overview

Finoryx models an end-to-end financial ledger and intelligence platform:

- **Starter Foundation vs. Independent Enhancements**: Built upon an asynchronous Kafka transaction-ingestion starter skeleton (`TransactionListener`, `TaskOneTests`–`TaskFiveTests`, incentive microservice JAR), and independently extended with `BigDecimal` financial precision, atomic settlement, idempotency, optimistic locking, audit logging, Spring Security + JWT RBAC, Customer 360 & business KPI analytics, an offline-trained Random Forest fraud scoring service, a read-only Gemini financial assistant with deterministic fallback, a React/TypeScript dashboard, and client-side PDF/CSV financial reporting.

---

## 2. Main Features

- **Atomic Transaction Settlement**: `BigDecimal` (`NUMERIC(19,2)`) arithmetic, `Idempotency-Key` + SHA-256 payload verification, `@Version` optimistic locking with bounded retries, and `REQUIRES_NEW` audit logging.
- **Role-Based Security**: Stateless JWT authentication, BCrypt password hashing, login throttling, token revocation, server-side account ownership (`ADMIN`,`CUSTOMER`), and security audit logs.
- **Financial & Business Analytics**: Platform KPIs, `Asia/Kolkata` reporting boundaries, period-over-period comparisons, 24-hour/day-of-week/amount-tier behavior analytics, Customer 360 profiles, activity segmentation, top-customer concentration, and deterministic business insights.
- **ML Fraud Monitoring**: Non-blocking FastAPI Random Forest (`v1.1.0`) risk scoring, prediction coverage tracking, and an offline PaySim benchmark comparison dashboard (`v1.0.0` vs `v1.1.0`).
- **AI Financial Assistant (Finoryx AI)**: Read-only natural-language Q&A backed by Spring Boot financial context, Google Gemini API integration, and deterministic local fallback.
- **PDF & CSV Financial Reporting**: Selectable, multi-page A4 PDF reports (`jsPDF` + `jspdf-autotable`) and formula-safe UTF-8 CSV exports for account statements, filtered transaction histories, monthly summaries, platform reports, fraud monitoring, and ML model performance.

---

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Java 17, Spring Boot 3.2.5, Spring Data JPA, Hibernate, Spring Security, OAuth2 Resource Server (JWT), Apache Kafka |
| **Database** | H2 Database (active local/test store), Flyway SQL migrations (PostgreSQL scripts prepared; runtime deferred) |
| **ML Service** | Python 3.12, FastAPI, Uvicorn, Scikit-learn (`RandomForestClassifier`), Pandas, NumPy, Joblib |
| **AI Integration** | Google Gemini REST API (`java.net.http.HttpClient`) with deterministic local fallback |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query, Axios, Recharts, Lucide React, `jsPDF`, `jspdf-autotable` |
| **Testing** | JUnit 5, Spring Boot Test, Embedded Kafka, Pytest, Vitest, React Testing Library, Playwright |

---

## 4. System Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript UI"] -->|Bearer JWT / REST| API["Spring Boot 3.2.5 API (:33400)"]
    Kafka["Apache Kafka (trader-updates)"] --> Listener["TransactionListener"]
    Listener --> Settlement["SettlementService + Validation"]
    API --> Settlement
    Settlement --> H2["H2 Database"]
    Settlement -->|HTTP| Incentive["Incentive Service (:8080)"]
    Settlement -->|Non-blocking HTTP| ML["FastAPI ML Service (:8001)"]
    API -->|Financial Context| Gemini["Gemini API + Local Fallback"]
```

---

## 5. Project Folder Structure

```text
Finoryx/
├── backend/                            # Spring Boot 3.2.5 Maven project
│   ├── src/main/java/com/jpmc/midascore/   # Controllers, services, entities, repositories, security
│   ├── src/main/resources/                 # application.yml, Flyway migrations, prompts, legacy static HTML
│   ├── src/test/java/com/jpmc/midascore/   # JUnit 5 & Spring Boot integration tests
│   └── pom.xml                             # Maven build configuration
├── frontend/                           # React 19 + TypeScript + Vite dashboard & PDF/CSV reporting
│   ├── public/fonts/                   # Open-source NotoSans font for INR PDF rendering
│   ├── src/                            # Pages, components, hooks, services, types, utilities, Vitest tests
│   └── e2e/                            # Playwright end-to-end verification specs
├── machine-learning/                   # PaySim preprocessing, training, evaluation, FastAPI service & pytest
├── database/                           # SQL migrations and analytical reporting queries
├── power-bi/                           # Reporting CSV export definitions, Power Query M scripts & data model docs
├── services/                           # External incentive microservice JAR
├── docs/                               # Technical architecture, API, security, analytics & ML documentation
├── .github/workflows/                  # GitHub Actions CI configuration
├── start-dev.ps1                       # One-command Windows local dev launcher (all services)
├── docker-compose.yml                  # Containerized Kafka, Incentive service & backend stack
├── Dockerfile                          # Multi-stage backend container build
└── .env.example                        # Environment variable placeholders
```

---

## 6. Transaction Processing Workflow

1. **Ingestion**: Transfers arrive via `POST /api/transactions/transfer` (authenticated `CUSTOMER`/`ADMIN`) or Kafka topic `trader-updates`.
2. **Validation & Idempotency**: Validates positive amounts (max 2 decimal places), distinct active accounts, sufficient balance, and `Idempotency-Key` SHA-256 payload consistency.
3. **Atomic Settlement**: Deducts principal from sender, fetches optional reward from the Incentive service (`http://localhost:8080/incentive`), credits recipient (`amount + incentive`), and persists `TransactionRecord` with `@Version` optimistic locking.
4. **Auditing & Monitoring**: Records `SUCCESS`, `REJECTED`, or `FAILED` outcomes in `TransactionAuditRecord` (`REQUIRES_NEW`) and triggers non-blocking ML fraud scoring.

---

## 7. Machine Learning Fraud Detection

- **Dataset**: Trained and evaluated offline on the synthetic **PaySim** mobile-money dataset (excluded from Git).
- **Active Model**: `RandomForestClassifier` **v1.1.0** (`n_estimators=150`, `max_depth=20`, `min_samples_leaf=10`, `class_weight="balanced"`, `random_state=42`, decision threshold `0.95`).
- **Offline Test Benchmark (918,617 records, 4,006 fraud cases)**:
  - **v1.1.0**: Precision `52.00%`, Recall `38.27%`, F1-score `0.4409`, Average Precision `0.4069`, TN `913,196`, FP `1,415`, FN `2,473`, TP `1,533`.
  - **v1.0.0** (threshold `0.80`): Precision `20.80%`, Recall `51.00%`, F1-score `0.2955`, Average Precision `0.3972`, FP `7,778`, FN `1,963`, TP `2,043`.
- **Operational Mode**: **Monitoring-only**. Model scores are uncalibrated risk indicators and never automatically block or reverse settled transactions.

---

## 8. Financial Analytics

- **Overview & Business KPIs**: `/api/analytics/overview`, `/api/analytics/business-overview` (settled volume, incentives, success/rejection/failure rates, daily averages, active customer rate).
- **Behaviour & Comparisons**: `/api/analytics/transaction-patterns` (24-hour IST distribution, day-of-week, weekday vs. weekend, amount tiers, failure analysis), `/api/analytics/comparison` (previous period, MTD, WTD, presets, percentage-point changes).
- **Customer 360 & Insights**: `/api/analytics/customers/{id}/profile`, `/cash-flow`, `/segments`, `/top`, `/api/analytics/customer-insights` (top-5/top-10 concentration), `/api/analytics/business-insights` (rule-based), `/api/analytics/model-performance`.

---

## 9. AI Financial Assistant

- **Read-Only Financial Context**: Classifies intents (`FinancialIntentService`), enforces account ownership, and aggregates authorized metrics (`FinancialContextService`).
- **Gemini & Fallback**: Calls Google Gemini when `GEMINI_ENABLED=true` and `GEMINI_API_KEY` is provided; otherwise falls back deterministically (`LOCAL_DATA`, `FALLBACK`, `NO_DATA`, `UNSUPPORTED`) without external calls.

---

## 10. Authentication and Authorization

- **Roles**:
  - `CUSTOMER`: Own balance, transfers, transaction history, personal analytics, personal risk alerts, Finoryx AI, personal PDF/CSV reports.
  - `ANALYST`: Aggregate financial analytics, pseudonymized customer insights, fraud monitoring, ML model performance, aggregate reports.
  - `ADMIN`: Platform-wide analytics, transaction history, user management, security audit logs, fraud prediction inspection, platform reports.
- **Security Controls**: In-memory JWT storage in React, BCrypt (`strength=12`), token-version invalidation on password change/logout, and HTTP `401`/`403` enforcement.

---

## 11. PDF and CSV Reporting

- **PDF Reports** (lazy-loaded `jsPDF` + `jspdf-autotable`, `NotoSans-Regular.ttf` for `₹` rendering):
  - Customer Account Statement (`My Account`)
  - Monthly Financial Summary (`My Account`)
  - Filtered Transaction History Report (`Transactions`)
  - Platform Financial Report (`Financial Analytics`)
  - Fraud Monitoring Report (`Fraud Monitoring`)
  - ML Model Performance Report (`Model Performance`)
- **CSV Exports**: Formula-injection protected, UTF-8 encoded, numeric 2-decimal amounts without currency symbols, and pagination-aware for platform history.

---

## 12. Local Development Setup

### Prerequisites

- **Java 17** JDK (`JAVA_HOME` configured)
- **Node.js 20+** and **npm**
- **Python 3.11+** (for the optional FastAPI ML service)

### Quick Start (Windows PowerShell)

Start the ML service (`:8001`), Incentive service (`:8080`), Spring Boot backend (`:33400`), and React frontend (`:5173`) together with synthetic demo data and session-generated demo credentials:

```powershell
.\start-dev.ps1
```

Optional flags: `-NoDemo` (disable `analytics-demo` profile), `-SkipMl`, `-SkipIncentive`.

### 13. Environment Configuration

Copy values from [.env.example](.env.example) into your shell session (never commit `.env` or secrets):

```powershell
# Generate a random 256-bit+ JWT secret in PowerShell
$env:JWT_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
$env:GEMINI_ENABLED = "false"
```

### 14. Running the Backend

```powershell
cd backend

# Standard H2 mode (port 33400)
.\mvnw.cmd spring-boot:run

# Isolated synthetic analytics demonstration profile
$env:SPRING_PROFILES_ACTIVE = "analytics-demo"
$env:SECURITY_DEMO_ENABLED = "true"
.\mvnw.cmd spring-boot:run
```

*(Optional incentive microservice: `java -jar services/transaction-incentive-api.jar` on port `8080`.)*

### 15. Running the React Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (or the Vite-assigned port).

### 16. Running the ML Prediction Service

```powershell
cd machine-learning
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8001
```

---

## 17. Running Automated Tests

```powershell
# Java Backend (JUnit 5 + Spring Boot Test + Embedded Kafka)
cd backend
.\mvnw.cmd clean verify -B

# Python ML Suite
cd machine-learning
.\.venv\Scripts\python.exe -m pytest -v

# React Frontend
cd frontend
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## 18. Known Limitations

- **Active Database**: H2 is the active local database; PostgreSQL runtime verification and Flyway migrations for post-Phase 2 entities (`fraud_predictions`, `app_users`, `revoked_tokens`, `security_audit_records`, `chat_conversations`, `chat_messages`) remain deferred.
- **ML Model**: Trained on synthetic PaySim data; outputs uncalibrated monitoring scores rather than real-world banking fraud probabilities.
- **Gemini AI**: Live AI responses require an external `GEMINI_API_KEY` and network access; local deterministic fallback handles offline/timeout scenarios.
- **Legacy HTML Dashboard**: Preserved at `/` (`backend/src/main/resources/static/index.html`) alongside the modern React frontend.

---

## 19. Future Improvements

- Complete PostgreSQL Flyway migrations (`V5+`) and run full integration verification against a live PostgreSQL instance.
- Add document-based RAG over financial policy documents for Finoryx AI.
- Configure external object storage / Git LFS for large `.joblib` ML artifacts and release binaries.

---

## License

This project is licensed under the MIT License.
