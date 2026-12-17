# PaySim Data Cleaning Report

- **Original Row Count**: `6,362,620`
- **Cleaned Row Count**: `6,362,620`
- **Original Column Count**: `11`
- **Invalid Records Removed**: `0`
- **Exact Duplicate Rows Removed**: `0`
- **Fraud Records Before Cleaning**: `8,213`
- **Fraud Records After Cleaning**: `8,213`
- **Final Class Distribution**: Legitimate = `6,354,407`, Fraud = `8,213`
- **Missing Values Per Column**: `{'step': 0, 'type': 0, 'amount': 0, 'nameOrig': 0, 'oldbalanceOrg': 0, 'newbalanceOrig': 0, 'nameDest': 0, 'oldbalanceDest': 0, 'newbalanceDest': 0, 'isFraud': 0, 'isFlaggedFraud': 0}`

## Cleaning Decisions
- Standardized `type`, `nameOrig`, and `nameDest` whitespace/casing.
- Validated finite numeric values, `step >= 1`, `amount >= 0`, `isFraud` in `{0, 1}`, and supported transaction types.
- Preserved high-value transactions and zero-balance rows (never fabricated values or removed valid fraud outliers).
- Removed only exact full-row duplicates rather than dropping legitimate repeated-value transactions.
