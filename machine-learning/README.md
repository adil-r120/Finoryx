# MidasCore Machine Learning Fraud Detection (Phase 3)

## Overview
This module implements a **Random Forest** fraud risk scoring pipeline trained on the synthetic **PaySim** mobile-money dataset (`datasets/raw/Financial Datasets For Fraud Detection.csv`) and served via **FastAPI** (`http://127.0.0.1:8000`) for monitoring integration with the Spring Boot backend.

> **Important Disclaimer**: The model is trained on synthetic PaySim simulation data and has **not** been validated against real banking transactions. It runs in **monitoring mode** to flag suspicious transactions for review rather than automatically blocking settlements.

## Folder Structure
- `src/` — Modular pipeline (`inspect_data.py`, `clean_data.py`, `split_data.py`, `analyze_data.py`, `build_features.py`, `train_model.py`, `evaluate_model.py`, `predict_fraud.py`)
- `api/` — FastAPI service (`main.py`, `schemas.py`, `prediction_service.py`)
- `models/` — Saved `fraud_detection_model.joblib` and `model_metadata.json`
- `reports/` — Generated Markdown reports and PNG charts (`reports/charts/`)
- `tests/` — Pytest unit and FastAPI integration tests (`test_*.py`)
- `run_pipeline.py` — End-to-end training & evaluation runner

## Windows PowerShell Setup & Commands
```powershell
# 1. Create and activate virtual environment
python -m venv machine-learning\.venv
.\machine-learning\.venv\Scripts\Activate.ps1

# 2. Install dependencies
pip install -r machine-learning\requirements.txt

# 3. Run the complete ML pipeline (from machine-learning/)
cd machine-learning
python run_pipeline.py

# 4. Run Python unit & API tests
python -m pytest -v

# 5. Start FastAPI service (http://127.0.0.1:8000/docs)
uvicorn api.main:app --host 127.0.0.1 --port 8000
```

## FastAPI Endpoints
- `GET /health` — Service status, model load state, and version
- `GET /model/info` — Algorithm, feature schema, threshold, evaluation metrics, and limitations
- `POST /predict` — Validates `{amount, transactionType, hourOfDay}` and returns `{riskScore, riskLevel, suspicious, modelVersion, riskIndicators}`
