# Business Metrics & Definitions

- **Total Settled Volume**: Sum of `transactions[transaction_amount]` (`status = SUCCESS`). Excludes rejected/failed attempts and incentives.
- **Total Incentives**: Sum of `transactions[incentive_amount]`.
- **Recipient Credit**: `transaction_amount + incentive_amount`.
- **Customer Net Cash Flow**: `total_money_received + total_incentives - total_money_sent`. Across all customers in an internal transfer system, `Sum(net_cash_flow) = Sum(total_incentives)`.
- **Attempt Success Rate**: `Successful Attempts / Total Attempts × 100`.
- **Prediction Coverage**: `Completed Predictions / Eligible Settled Transactions × 100`.
- **Suspicious Rate**: `Suspicious Completed Predictions / Completed Predictions × 100`.
- **Model Trade-Off (`v1.0.0` -> `v1.1.0`)**: Changing hyperparameters (`n_estimators=150, max_depth=20, min_samples_leaf=10, class_weight=balanced`) and raising threshold (`0.80` -> `0.95`) reduced test false positives by ~81.8% (`7,778` -> `1,415`) and improved precision (`0.2080` -> `0.5200`) and F1 (`0.2955` -> `0.4409`), while reducing recall (`0.5100` -> `0.3827`, `510` fewer true positives).
