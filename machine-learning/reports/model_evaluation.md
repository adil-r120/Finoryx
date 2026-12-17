# Model Evaluation Report (v1.0.0 vs v1.1.0)

> **Important Note**: Scores from both `v1.0.0` and `v1.1.0` represent uncalibrated Random Forest **model risk scores** trained on synthetic PaySim data—not guaranteed fraud probabilities. The model operates strictly in **monitoring mode** and does not automatically block settlements.

---

## 1. Selected Model (`v1.1.0` — `candidate_4`, Threshold `0.95`)
- **Algorithm**: `RandomForestClassifier` (`n_estimators=150`, `max_depth=20`, `min_samples_leaf=10`, `class_weight="balanced"`, `random_state=42`)
- **Decision Threshold**: `0.95` (selected on validation set)

### `v1.1.0` Validation Set Breakdown (`steps 324–378`)
| Category | Total Records | Frauds | Precision | Recall | F1-Score | Average Precision (PR-AUC) | Confusion Matrix (`TN / FP / FN / TP`) |
|---|---|---|---|---|---|---|---|
| **ALL** | `980,416` | `564` | `0.1574` | `0.3351` | `0.2142` | `0.2475` | `978,840 / 1,012 / 375 / 189` |
| **TRANSFER** | `83,440` | `282` | `0.0704` | `0.2518` | `0.1100` | `0.0935` | `82,220 / 938 / 211 / 71` |
| **CASH_OUT** | `344,551` | `282` | `0.6146` | `0.4184` | `0.4979` | `0.4285` | `344,195 / 74 / 164 / 118` |

### `v1.1.0` Untouched Test Set Breakdown (`steps 379–743`)
| Category | Total Records | Frauds | Precision | Recall | F1-Score | Average Precision (PR-AUC) | Confusion Matrix (`TN / FP / FN / TP`) |
|---|---|---|---|---|---|---|---|
| **ALL** | `918,617` | `4,006` | `0.5200` | `0.3827` | `0.4409` | `0.4069` | `913,196 / 1,415 / 2,473 / 1,533` |
| **TRANSFER** | `80,221` | `2,003` | `0.3895` | `0.3070` | `0.3434` | `0.2495` | `77,254 / 964 / 1,388 / 615` |
| **CASH_OUT** | `310,302` | `2,003` | `0.6706` | `0.4583` | `0.5445` | `0.5245` | `307,848 / 451 / 1,085 / 918` |

---

## 2. Archived Baseline Model (`v1.0.0`, Threshold `0.80`)
- **Algorithm**: `RandomForestClassifier` (`n_estimators=100`, `max_depth=12`, `min_samples_leaf=5`, `class_weight="balanced_subsample"`, `random_state=42`)
- **Archived Artifacts**: `machine-learning/models/archive_v1_0_0/` and `machine-learning/reports/model_evaluation_v1.0.0.md`

| Partition | Category | Total Records | Frauds | Precision | Recall | F1-Score | Average Precision (PR-AUC) | Confusion Matrix (`TN / FP / FN / TP`) |
|---|---|---|---|---|---|---|---|---|
| **Validation** | **ALL** | `980,416` | `564` | `0.0280` | `0.4699` | `0.0529` | `0.2251` | `968,948 / 9,204 / 299 / 265` (est. from Val) |
| **Test** | **ALL** | `918,617` | `4,006` | `0.2080` | `0.5100` | `0.2955` | `0.3972` | `906,833 / 7,778 / 1,963 / 2,043` |
| **Test** | **TRANSFER** | `80,221` | `2,003` | `0.1423` | `0.4453` | `0.2156` | `0.2451` | — |
| **Test** | **CASH_OUT** | `310,302` | `2,003` | `0.3241` | `0.5746` | `0.4145` | `0.5121` | — |

## 3. Threshold Trade-Off (`0.80` vs `0.95`)
- Raising the decision threshold from `0.80` (`v1.0.0`) to `0.95` (`v1.1.0`) requires stronger tree consensus before flagging a transaction as `suspicious=true`.
- On the test set, this reduced false positives by **81.8%** (`7,778` -> `1,415`) and increased Precision from `20.80%` to `52.00%`, at the trade-off of catching `510` fewer frauds (`TP: 2,043 -> 1,533`, Recall `51.00% -> 38.27%`).
