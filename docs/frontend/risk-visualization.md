# Risk Visualization & Uncalibrated Score Formatting

## Risk Categories

The UI renders only backend-defined risk categories:
- `LOW` — Emerald green badge
- `MEDIUM` — Amber badge
- `HIGH` — Red badge
- `UNAVAILABLE` / unknown — Neutral grey badge

## Prediction Status Separation

Predictions with `predictionStatus === 'UNAVAILABLE'` (for example, when the Python FastAPI service is offline during fallback) are **never** classified as `LOW` risk. They are rendered with `PredictionStatusBadge` (`UNAVAILABLE`) and counted in a dedicated KPI card and chart bucket.

## Uncalibrated Model Score Formatting (`formatRiskScore`)

- Raw model scores in `[0, 1]` are formatted on a 100-point scale (e.g., `0.9663` -> `96.63 / 100`).
- `null` or `UNAVAILABLE` scores render as `Unavailable`.
- `RiskScoreMeter` visualizes the score against the `0.95` (`95 / 100`) decision threshold marker and includes a clear disclaimer that the score is an uncalibrated Random Forest output, not a guaranteed fraud probability.
