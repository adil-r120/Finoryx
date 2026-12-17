# MidasCore Power BI Reporting (Phase 8.1)

This directory contains the Power BI-ready reporting pipeline outputs, validation reports, and data modeling documentation generated from the MidasCore `analytics-demo` H2 database.

## Folder Structure

- `data/` — Generated UTF-8 CSV datasets (`customers.csv`, `transactions.csv`, `transaction_attempts.csv`, `fraud_predictions.csv`, `customer_summary.csv`, `calendar.csv`, `model_performance.csv`; excluded from Git via `.gitignore`).
- `validation/` — Automated `data_quality_report.md`, `reconciliation_report.md`, and `export_summary.json`.
- `documentation/` — Data dictionary, star schema relationships, cleaning rules, business metrics, and Power BI Desktop import guide.
- `dashboards/` — Reserved for Phase 8.2 Power BI Desktop (`.pbix`) dashboards.

## Reproducing the Export (Windows PowerShell)

```powershell
$env:SERVER_PORT = '33405'
$env:SPRING_PROFILES_ACTIVE = 'analytics-demo'
$bytes = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$env:REPORTING_EXPORT_ENABLED = 'true'
$env:REPORTING_EXPORT_DIRECTORY = 'power-bi/data'
java -jar target/midas-core-1.0.0.jar
```
