# Model Evaluation Report (Untouched Test Set)

- **Model Version**: `1.0.0`
- **Test Rows**: `918,617` (Fraud: `4,006`)
- **Selected Decision Threshold**: `0.8` (chosen on validation set)
- **Accuracy**: `0.9894`
- **Precision**: `0.208`
- **Recall**: `0.51`
- **F1-Score**: `0.2955`
- **ROC-AUC**: `0.9436`
- **PR-AUC (Average Precision)**: `0.3972`
- **False Positive Rate**: `0.0085`
- **False Negative Rate**: `0.49`

## Confusion Matrix
- **True Negatives (TN)**: `906,833`
- **False Positives (FP)**: `7,778`
- **False Negatives (FN)**: `1,963`
- **True Positives (TP)**: `2,043`

## Limitations
- Scores represent uncalibrated Random Forest risk scores on synthetic PaySim data.
- Intended for monitoring and analyst review, not automatic transaction blocking.
