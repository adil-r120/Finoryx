# Phase 3.1 Model Optimization & Comparison Report

## 1. Chronological Partition & Historical Coverage Analysis
- **Train**: `steps 1–323` | Rows: `4,463,587` | Fraud: `3,643` (`0.0816%`)
- **Validation**: `steps 324–378` | Rows: `980,416` | Fraud: `564` (`0.0575%`)
- **Test**: `steps 379–743` | Rows: `918,617` | Fraud: `4,006` (`0.4361%`)
- **Repeat Senders (`nameOrig`) in Train**: `0.1039%` across `4,458,949` unique senders.
- **Repeat Recipients (`nameDest`) in Train**: `16.9196%` across `1,905,776` unique recipients.

> **Why Validation Has 564 Frauds vs Test 4,006 Frauds**: In PaySim, simulated fraud activity accelerates sharply in later simulation steps (`step > 395`), so chronological splitting naturally places higher fraud prevalence in the final test period.

> **Why Historical Sender Velocity Features Were Rejected**: Because `0.1039%` of senders repeat (`0.1039%` in train), historical per-sender averages and frequency features have near-zero coverage in PaySim and would default to cold-start values on almost every row.

## 2. Existing Model Evaluation by Transaction Type
| Partition | Type | Rows | Frauds | Prevalence | Precision | Recall | F1 | PR-AUC |
|---|---|---|---|---|---|---|---|---|
| Validation | ALL | 980,416 | 564 | 0.0575% | 0.028 | 0.4699 | 0.0529 | 0.2251 |
| Validation | TRANSFER | 83,440 | 282 | 0.338% | 0.0134 | 0.4184 | 0.026 | 0.0778 |
| Validation | CASH_OUT | 344,551 | 282 | 0.0818% | 0.2155 | 0.5213 | 0.305 | 0.4115 |
| Test | ALL | 918,617 | 4,006 | 0.4361% | 0.208 | 0.51 | 0.2955 | 0.3972 |
| Test | TRANSFER | 80,221 | 2,003 | 2.4969% | 0.1423 | 0.4453 | 0.2156 | 0.2451 |
| Test | CASH_OUT | 310,302 | 2,003 | 0.6455% | 0.3241 | 0.5746 | 0.4145 | 0.5121 |

## 3. Curated Hyperparameter Search (Validation Set)
| Candidate | n_estimators | max_depth | min_samples_leaf | class_weight | Train (s) | Latency (ms) | Best Threshold | Val Precision | Val Recall | Val F1 | Val PR-AUC |
|---|---|---|---|---|---|---|---|---|---|---|---|
| candidate_1 | 100 | 10 | 5 | balanced_subsample | 20.03 | 17.37 | 0.95 | 0.0936 | 0.3528 | 0.148 | 0.2437 |
| candidate_2 | 150 | 15 | 5 | balanced_subsample | 33.83 | 28.33 | 0.95 | 0.2136 | 0.2837 | 0.2437 | 0.2206 |
| candidate_3 | 200 | 15 | 2 | balanced_subsample | 45.37 | 25.65 | 0.9 | 0.1856 | 0.2926 | 0.2271 | 0.1863 |
| candidate_4 | 150 | 20 | 10 | balanced | 31.79 | 18.24 | 0.95 | 0.1574 | 0.3351 | 0.2142 | 0.2475 |
| candidate_5 | 150 | 15 | 5 | None | 32.06 | 28.65 | 0.9 | 0.9048 | 0.1684 | 0.284 | 0.2306 |
| candidate_6 | 200 | 20 | 5 | balanced_subsample | 56.38 | 28.69 | 0.95 | 0.2218 | 0.2855 | 0.2496 | 0.2264 |

## 4. Dedicated TRANSFER-Only Candidate (Validation Set)
- **Validation `TRANSFER` Rows**: `83,440` (Fraud: `282`)
- **Existing Multi-Type Model on `TRANSFER` (Val)**: Precision=`0.0134`, Recall=`0.4184`, F1=`0.026`, PR-AUC=`0.0778`
- **TRANSFER-Only Candidate (Val)**: Threshold=`0.75`, Precision=`0.1167`, Recall=`0.2234`, F1=`0.1533`, PR-AUC=`0.0559`, Train=`26.68s`

## 5. Threshold Trade-Off Table (Best Candidate on Validation)
| Threshold | Precision | Recall | F1 | FP | FN | Alert Volume |
|---|---|---|---|---|---|---|
| 0.3 | 0.0069 | 0.6436 | 0.0137 | 52,095 | 201 | 52,458 |
| 0.5 | 0.0161 | 0.5284 | 0.0313 | 18,177 | 266 | 18,475 |
| 0.7 | 0.0377 | 0.4734 | 0.0698 | 6,821 | 297 | 7,088 |
| 0.8 | 0.0603 | 0.4574 | 0.1066 | 4,018 | 306 | 4,276 |
| 0.85 | 0.0756 | 0.4397 | 0.129 | 3,032 | 316 | 3,280 |
| 0.9 | 0.1042 | 0.4096 | 0.1662 | 1,985 | 333 | 2,216 |
| 0.95 | 0.1574 | 0.3351 | 0.2142 | 1,012 | 375 | 1,201 |

## 6. Final Model Selection Decision
- **Existing Model Validation PR-AUC**: `0.2251`
- **Best Candidate Validation PR-AUC**: `0.2475` (`candidate_4`)
- **Promote Candidate?**: `YES`
