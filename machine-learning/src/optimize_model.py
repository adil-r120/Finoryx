import json
import time
from pathlib import Path
import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline

from .build_features import build_feature_frame, create_preprocessor
from .config import (
    CHARTS_DIR,
    METADATA_PATH,
    MODEL_PATH,
    MODELS_DIR,
    RANDOM_SEED,
    REPORTS_DIR,
    TEST_PATH,
    TRAIN_PATH,
    VALIDATION_PATH,
)


def compute_metrics(y_true: np.ndarray, y_scores: np.ndarray, threshold: float) -> dict:
    y_preds = (y_scores >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_preds, labels=[0, 1]).ravel()
    return {
        "accuracy": round(float(accuracy_score(y_true, y_preds)), 4),
        "precision": round(float(precision_score(y_true, y_preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_preds, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_preds, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_scores)), 4) if len(np.unique(y_true)) > 1 else 0.0,
        "pr_auc": round(float(average_precision_score(y_true, y_scores)), 4) if len(np.unique(y_true)) > 1 else 0.0,
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
        "alert_volume": int(fp + tp),
    }


def analyze_partitions_and_history(train_df: pd.DataFrame, val_df: pd.DataFrame, test_df: pd.DataFrame) -> dict:
    partitions = {}
    for name, df in [("train", train_df), ("validation", val_df), ("test", test_df)]:
        frauds = int((df["isFraud"] == 1).sum())
        rows = int(len(df))
        partitions[name] = {
            "rows": rows,
            "step_min": int(df["step"].min()),
            "step_max": int(df["step"].max()),
            "fraud_count": frauds,
            "fraud_prevalence_pct": round(frauds / rows * 100.0, 4) if rows else 0.0,
        }

    # Measure historical repeat-account coverage in training set
    orig_counts = train_df["nameOrig"].value_counts()
    dest_counts = train_df["nameDest"].value_counts()
    repeat_orig_pct = round(float((orig_counts > 1).sum() / len(orig_counts) * 100.0), 4)
    repeat_dest_pct = round(float((dest_counts > 1).sum() / len(dest_counts) * 100.0), 4)

    return {
        "partitions": partitions,
        "unique_senders_train": int(len(orig_counts)),
        "repeat_senders_pct": repeat_orig_pct,
        "unique_recipients_train": int(len(dest_counts)),
        "repeat_recipients_pct": repeat_dest_pct,
    }


def evaluate_by_type(model, df: pd.DataFrame, threshold: float) -> dict:
    results = {}
    for group_name, subset in [
        ("ALL", df),
        ("TRANSFER", df[df["type"] == "TRANSFER"]),
        ("CASH_OUT", df[df["type"] == "CASH_OUT"]),
    ]:
        x = build_feature_frame(subset)
        y = subset["isFraud"].astype(int).to_numpy()
        scores = model.predict_proba(x)[:, 1]
        metrics = compute_metrics(y, scores, threshold)
        metrics["rows"] = int(len(subset))
        metrics["fraud_count"] = int(y.sum())
        metrics["fraud_prevalence_pct"] = round(int(y.sum()) / len(subset) * 100.0, 4) if len(subset) else 0.0
        results[group_name] = metrics
    return results


def measure_latency_ms(model, sample_df: pd.DataFrame, n_runs: int = 50) -> float:
    single = build_feature_frame(sample_df.iloc[[0]])
    start = time.perf_counter()
    for _ in range(n_runs):
        model.predict_proba(single)
    elapsed_ms = (time.perf_counter() - start) * 1000.0 / n_runs
    return round(elapsed_ms, 2)


def run_optimization() -> dict:
    candidates_dir = MODELS_DIR / "candidates"
    candidates_dir.mkdir(parents=True, exist_ok=True)
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)

    existing_model = joblib.load(MODEL_PATH)
    existing_meta = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    existing_threshold = float(existing_meta["decision_threshold"])

    train_df = pd.read_csv(TRAIN_PATH)
    val_df = pd.read_csv(VALIDATION_PATH)
    test_df = pd.read_csv(TEST_PATH)

    data_audit = analyze_partitions_and_history(train_df, val_df, test_df)

    # Evaluate existing model by transaction type on validation & test
    existing_val_by_type = evaluate_by_type(existing_model, val_df, existing_threshold)
    existing_test_by_type = evaluate_by_type(existing_model, test_df, existing_threshold)

    # Prepare reproducible training sample (all fraud + 500k legit)
    fraud_train = train_df[train_df["isFraud"] == 1]
    legit_train = train_df[train_df["isFraud"] == 0].sample(n=500_000, random_state=RANDOM_SEED)
    sampled_train = pd.concat([fraud_train, legit_train], ignore_index=True).sample(
        frac=1.0, random_state=RANDOM_SEED
    ).reset_index(drop=True)

    x_train = build_feature_frame(sampled_train)
    y_train = sampled_train["isFraud"].astype(int).to_numpy()
    x_val = build_feature_frame(val_df)
    y_val = val_df["isFraud"].astype(int).to_numpy()

    # Curated, resource-conscious parameter search (6 targeted candidates)
    param_grid = [
        {"n_estimators": 100, "max_depth": 10, "min_samples_leaf": 5, "class_weight": "balanced_subsample"},
        {"n_estimators": 150, "max_depth": 15, "min_samples_leaf": 5, "class_weight": "balanced_subsample"},
        {"n_estimators": 200, "max_depth": 15, "min_samples_leaf": 2, "class_weight": "balanced_subsample"},
        {"n_estimators": 150, "max_depth": 20, "min_samples_leaf": 10, "class_weight": "balanced"},
        {"n_estimators": 150, "max_depth": 15, "min_samples_leaf": 5, "class_weight": None},
        {"n_estimators": 200, "max_depth": 20, "min_samples_leaf": 5, "class_weight": "balanced_subsample"},
    ]

    experiment_results = []
    best_candidate = None
    best_pr_auc = -1.0

    for idx, params in enumerate(param_grid, start=1):
        pipe = Pipeline(
            steps=[
                ("preprocessor", create_preprocessor()),
                ("classifier", RandomForestClassifier(**params, random_state=RANDOM_SEED, n_jobs=-1)),
            ]
        )
        t0 = time.perf_counter()
        pipe.fit(x_train, y_train)
        dur = round(time.perf_counter() - t0, 2)

        val_scores = pipe.predict_proba(x_val)[:, 1]
        val_pr_auc = float(average_precision_score(y_val, val_scores))
        val_roc_auc = float(roc_auc_score(y_val, val_scores))

        # Find best F1 threshold on validation
        best_t, best_f1 = 0.50, -1.0
        for th in np.arange(0.20, 0.96, 0.05):
            f1 = f1_score(y_val, (val_scores >= th).astype(int), zero_division=0)
            if f1 > best_f1:
                best_f1 = f1
                best_t = float(round(th, 2))

        m = compute_metrics(y_val, val_scores, best_t)
        latency = measure_latency_ms(pipe, val_df)
        rec = {
            "id": f"candidate_{idx}",
            "params": params,
            "train_seconds": dur,
            "latency_ms": latency,
            "best_threshold": best_t,
            "val_pr_auc": round(val_pr_auc, 4),
            "val_roc_auc": round(val_roc_auc, 4),
            "val_precision": m["precision"],
            "val_recall": m["recall"],
            "val_f1": m["f1_score"],
            "val_fp": m["fp"],
            "val_fn": m["fn"],
        }
        experiment_results.append(rec)

        if val_pr_auc > best_pr_auc:
            best_pr_auc = val_pr_auc
            best_candidate = (rec, pipe, val_scores)

    # Save best candidate separately (without overwriting existing production model)
    best_rec, best_pipe, best_val_scores = best_candidate
    joblib.dump(best_pipe, candidates_dir / "rf_optimized_candidate.joblib")

    # Dedicated TRANSFER-only candidate model
    tr_train = train_df[train_df["type"] == "TRANSFER"]
    tr_fraud = tr_train[tr_train["isFraud"] == 1]
    tr_legit = tr_train[tr_train["isFraud"] == 0]
    if len(tr_legit) > 250_000:
        tr_legit = tr_legit.sample(n=250_000, random_state=RANDOM_SEED)
    tr_sampled = pd.concat([tr_fraud, tr_legit], ignore_index=True).sample(frac=1.0, random_state=RANDOM_SEED)
    tr_val = val_df[val_df["type"] == "TRANSFER"]

    tr_pipe = Pipeline(
        steps=[
            ("preprocessor", create_preprocessor()),
            (
                "classifier",
                RandomForestClassifier(
                    n_estimators=150,
                    max_depth=15,
                    min_samples_leaf=5,
                    class_weight="balanced_subsample",
                    random_state=RANDOM_SEED,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    t0 = time.perf_counter()
    tr_pipe.fit(build_feature_frame(tr_sampled), tr_sampled["isFraud"].astype(int).to_numpy())
    tr_dur = round(time.perf_counter() - t0, 2)
    joblib.dump(tr_pipe, candidates_dir / "rf_transfer_only_candidate.joblib")

    tr_val_scores = tr_pipe.predict_proba(build_feature_frame(tr_val))[:, 1]
    tr_val_y = tr_val["isFraud"].astype(int).to_numpy()
    tr_best_t, tr_best_f1 = 0.50, -1.0
    for th in np.arange(0.20, 0.96, 0.05):
        f1 = f1_score(tr_val_y, (tr_val_scores >= th).astype(int), zero_division=0)
        if f1 > tr_best_f1:
            tr_best_f1 = f1
            tr_best_t = float(round(th, 2))
    tr_val_metrics = compute_metrics(tr_val_y, tr_val_scores, tr_best_t)
    tr_val_metrics["threshold"] = tr_best_t
    tr_val_metrics["train_seconds"] = tr_dur

    # Threshold trade-off table on validation for best candidate
    threshold_table = []
    for th in [0.30, 0.50, 0.70, 0.80, 0.85, 0.90, 0.95]:
        tm = compute_metrics(y_val, best_val_scores, th)
        tm["threshold"] = th
        threshold_table.append(tm)

    # Validation PR curve chart comparing existing vs best candidate
    existing_val_scores = existing_model.predict_proba(x_val)[:, 1]
    p_ex, r_ex, _ = precision_recall_curve(y_val, existing_val_scores)
    p_opt, r_opt, _ = precision_recall_curve(y_val, best_val_scores)

    fig, ax = plt.subplots(figsize=(7, 4.5))
    ax.plot(r_ex, p_ex, label=f"Existing RF (PR-AUC={existing_val_by_type['ALL']['pr_auc']})", lw=2)
    ax.plot(r_opt, p_opt, label=f"Best Candidate RF (PR-AUC={best_rec['val_pr_auc']})", lw=2, linestyle="--")
    ax.set_xlabel("Recall")
    ax.set_ylabel("Precision")
    ax.set_title("Validation Precision-Recall Curve: Existing vs Candidate RF")
    ax.legend()
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "optimization_pr_curve.png", dpi=150)
    plt.close(fig)

    # Decide whether candidate beats existing model on validation PR-AUC
    existing_val_pr_auc = existing_val_by_type["ALL"]["pr_auc"]
    candidate_beats_existing = best_rec["val_pr_auc"] > existing_val_pr_auc + 0.01

    report_lines = [
        "# Phase 3.1 Model Optimization & Comparison Report\n",
        "## 1. Chronological Partition & Historical Coverage Analysis",
        f"- **Train**: `steps {data_audit['partitions']['train']['step_min']}–{data_audit['partitions']['train']['step_max']}` | Rows: `{data_audit['partitions']['train']['rows']:,}` | Fraud: `{data_audit['partitions']['train']['fraud_count']:,}` (`{data_audit['partitions']['train']['fraud_prevalence_pct']}%`)",
        f"- **Validation**: `steps {data_audit['partitions']['validation']['step_min']}–{data_audit['partitions']['validation']['step_max']}` | Rows: `{data_audit['partitions']['validation']['rows']:,}` | Fraud: `{data_audit['partitions']['validation']['fraud_count']:,}` (`{data_audit['partitions']['validation']['fraud_prevalence_pct']}%`)",
        f"- **Test**: `steps {data_audit['partitions']['test']['step_min']}–{data_audit['partitions']['test']['step_max']}` | Rows: `{data_audit['partitions']['test']['rows']:,}` | Fraud: `{data_audit['partitions']['test']['fraud_count']:,}` (`{data_audit['partitions']['test']['fraud_prevalence_pct']}%`)",
        f"- **Repeat Senders (`nameOrig`) in Train**: `{data_audit['repeat_senders_pct']}%` across `{data_audit['unique_senders_train']:,}` unique senders.",
        f"- **Repeat Recipients (`nameDest`) in Train**: `{data_audit['repeat_recipients_pct']}%` across `{data_audit['unique_recipients_train']:,}` unique recipients.",
        "\n> **Why Validation Has 564 Frauds vs Test 4,006 Frauds**: In PaySim, simulated fraud activity accelerates sharply in later simulation steps (`step > 395`), so chronological splitting naturally places higher fraud prevalence in the final test period.",
        "\n> **Why Historical Sender Velocity Features Were Rejected**: Because `{0}%` of senders repeat (`{1}%` in train), historical per-sender averages and frequency features have near-zero coverage in PaySim and would default to cold-start values on almost every row.".format(data_audit['repeat_senders_pct'], data_audit['repeat_senders_pct']),
        "\n## 2. Existing Model Evaluation by Transaction Type",
        "| Partition | Type | Rows | Frauds | Prevalence | Precision | Recall | F1 | PR-AUC |",
        "|---|---|---|---|---|---|---|---|---|",
    ]
    for part_name, res in [("Validation", existing_val_by_type), ("Test", existing_test_by_type)]:
        for g in ["ALL", "TRANSFER", "CASH_OUT"]:
            m = res[g]
            report_lines.append(
                f"| {part_name} | {g} | {m['rows']:,} | {m['fraud_count']:,} | {m['fraud_prevalence_pct']}% | {m['precision']} | {m['recall']} | {m['f1_score']} | {m['pr_auc']} |"
            )

    report_lines.extend([
        "\n## 3. Curated Hyperparameter Search (Validation Set)",
        "| Candidate | n_estimators | max_depth | min_samples_leaf | class_weight | Train (s) | Latency (ms) | Best Threshold | Val Precision | Val Recall | Val F1 | Val PR-AUC |",
        "|---|---|---|---|---|---|---|---|---|---|---|---|",
    ])
    for r in experiment_results:
        p = r["params"]
        report_lines.append(
            f"| {r['id']} | {p['n_estimators']} | {p['max_depth']} | {p['min_samples_leaf']} | {p['class_weight']} | {r['train_seconds']} | {r['latency_ms']} | {r['best_threshold']} | {r['val_precision']} | {r['val_recall']} | {r['val_f1']} | {r['val_pr_auc']} |"
        )

    report_lines.extend([
        "\n## 4. Dedicated TRANSFER-Only Candidate (Validation Set)",
        f"- **Validation `TRANSFER` Rows**: `{existing_val_by_type['TRANSFER']['rows']:,}` (Fraud: `{existing_val_by_type['TRANSFER']['fraud_count']:,}`)",
        f"- **Existing Multi-Type Model on `TRANSFER` (Val)**: Precision=`{existing_val_by_type['TRANSFER']['precision']}`, Recall=`{existing_val_by_type['TRANSFER']['recall']}`, F1=`{existing_val_by_type['TRANSFER']['f1_score']}`, PR-AUC=`{existing_val_by_type['TRANSFER']['pr_auc']}`",
        f"- **TRANSFER-Only Candidate (Val)**: Threshold=`{tr_val_metrics['threshold']}`, Precision=`{tr_val_metrics['precision']}`, Recall=`{tr_val_metrics['recall']}`, F1=`{tr_val_metrics['f1_score']}`, PR-AUC=`{tr_val_metrics['pr_auc']}`, Train=`{tr_val_metrics['train_seconds']}s`",
        "\n## 5. Threshold Trade-Off Table (Best Candidate on Validation)",
        "| Threshold | Precision | Recall | F1 | FP | FN | Alert Volume |",
        "|---|---|---|---|---|---|---|",
    ])
    for tm in threshold_table:
        report_lines.append(
            f"| {tm['threshold']} | {tm['precision']} | {tm['recall']} | {tm['f1_score']} | {tm['fp']:,} | {tm['fn']:,} | {tm['alert_volume']:,} |"
        )

    report_lines.extend([
        "\n## 6. Final Model Selection Decision",
        f"- **Existing Model Validation PR-AUC**: `{existing_val_pr_auc}`",
        f"- **Best Candidate Validation PR-AUC**: `{best_rec['val_pr_auc']}` (`{best_rec['id']}`)",
        f"- **Promote Candidate?**: `{'YES' if candidate_beats_existing else 'NO — Retain Existing Model (Phase 3 v1.0.0)'}`",
    ])

    (REPORTS_DIR / "model_comparison.md").write_text("\n".join(report_lines) + "\n", encoding="utf-8")
    return {
        "data_audit": data_audit,
        "existing_val_by_type": existing_val_by_type,
        "existing_test_by_type": existing_test_by_type,
        "experiments": experiment_results,
        "best_candidate": best_rec,
        "transfer_only_val": tr_val_metrics,
        "candidate_beats_existing": candidate_beats_existing,
    }


if __name__ == "__main__":
    out = run_optimization()
    print(f"Optimization complete. Best candidate={out['best_candidate']['id']} (val PR-AUC={out['best_candidate']['val_pr_auc']}), existing val PR-AUC={out['existing_val_by_type']['ALL']['pr_auc']}, promote={out['candidate_beats_existing']}")
