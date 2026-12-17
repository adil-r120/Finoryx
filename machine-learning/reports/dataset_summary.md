# PaySim Dataset Inspection Summary

- **Filename**: `Financial Datasets For Fraud Detection.csv`
- **File Size**: `470.67 MB`
- **SHA-256**: `16910F90577B0D981BF8FF289714510BB89BC71BFF7D3F220F024E287E4EEA6B`
- **Total Rows**: `6,362,620`
- **Columns (11)**: `step, type, amount, nameOrig, oldbalanceOrg, newbalanceOrig, nameDest, oldbalanceDest, newbalanceDest, isFraud, isFlaggedFraud`
- **Dtypes**: `step: int64, type: object, amount: float64, nameOrig: object, oldbalanceOrg: float64, newbalanceOrig: float64, nameDest: object, oldbalanceDest: float64, newbalanceDest: float64, isFraud: int64, isFlaggedFraud: int64`
- **Fraud Labels**: `0` (Legitimate) = `6,354,407`, `1` (Fraud) = `8,213` (`0.1291%`)
- **Amount Range**: `0.00` to `92,445,516.64`
- **Missing Values**: `{'step': 0, 'type': 0, 'amount': 0, 'nameOrig': 0, 'oldbalanceOrg': 0, 'newbalanceOrig': 0, 'nameDest': 0, 'oldbalanceDest': 0, 'newbalanceDest': 0, 'isFraud': 0, 'isFlaggedFraud': 0}`

## Transaction Type Distribution
- `CASH_OUT`: `2,237,500`
- `PAYMENT`: `2,151,495`
- `CASH_IN`: `1,399,284`
- `TRANSFER`: `532,909`
- `DEBIT`: `41,432`

> **Note**: PaySim is a synthetic mobile-money simulation dataset and is not real banking data.
