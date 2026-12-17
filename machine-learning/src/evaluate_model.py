import json
from pathlib import Path
import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)

from .build_features import build_feature_frame
from .config import CHARTS_DIR, METADATA_PATH, MODEL_PATH, REPORTS_DIR, TEST_PATH


def evaluate_model(
    model_path: Path = MODEL_PATH,
    metadata_path: Path = METADATA_PATH,
    test_path: Path = TEST_PATH,
    charts_dir: Path = CHARTS_DIR,
    report_path: Path | None = None,
) -> dict:
    model = joblib.load(model_path)
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    threshold = float(metadata["decision_threshold"])

    test_df = pd.read_csv(test_path)
    x_test = build_feature_frame(test_df)
    y_test = test_df["isFraud"].astype(int).to_numpy()

    y_scores = model.predict_proba(x_test)[:, 1]
    y_preds = (y_scores >= threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(y_test, y_preds, labels=[0, 1]).ravel()
    fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0
    fnr = float(fn / (fn + tp)) if (fn + tp) > 0 else 0.0

    metrics = {
        "accuracy": round(float(accuracy_score(y_test, y_preds)), 4),
        "precision": round(float(precision_score(y_test, y_preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, y_preds, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_test, y_preds, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, y_scores)), 4) if len(np.unique(y_test)) > 1 else 0.0,
        "pr_auc": round(float(average_precision_score(y_test, y_scores)), 4) if len(np.unique(y_test)) > 1 else 0.0,
        "false_positive_rate": round(fpr, 4),
        "false_negative_rate": round(fnr, 4),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }

    metadata["test_rows"] = int(len(test_df))
    metadata["test_fraud_count"] = int(y_test.sum())
    metadata["evaluation_metrics"] = metrics
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    charts_dir.mkdir(parents=True, exist_ok=True)

    # 1. Confusion Matrix Chart
    fig, ax = plt.subplots(figsize=(5.5, 4.5))
    cm = np.array([[tn, fp], [fn, tp]])
    im = ax.imshow(cm, cmap="Blues")
    ax.set_xticks([0, 1], labels=["Pred Legit (0)", "Pred Fraud (1)"])
    ax.set_yticks([0, 1], labels=["Actual Legit (0)", "Actual Fraud (1)"])
    for i in range(2):
        for j in range(2):
            ax.text(j, i, f"{cm[i, j]:,}", ha="center", va="center", color="black", fontsize=11)
    ax.set_title(f"Test Confusion Matrix (Threshold={threshold})")
    fig.colorbar(im, ax=ax)
    fig.tight_layout()
    fig.savefig(charts_dir / "confusion_matrix.png", dpi=150)
    plt.close(fig)

    # 2. Precision-Recall Curve
    prec_vals, rec_vals, _ = precision_recall_curve(y_test, y_scores)
    fig, ax = plt.subplots(figsize=(6.5, 4.5))
    ax.plot(rec_vals, prec_vals, color="#dc2626", lw=2, label=f"PR-AUC = {metrics['pr_auc']:.4f}")
    ax.set_xlabel("Recall")
    ax.set_ylabel("Precision")
    ax.set_title("Test Precision-Recall Curve")
    ax.legend()
    fig.tight_layout()
    fig.savefig(charts_dir / "precision_recall_curve.png", dpi=150)
    plt.close(fig)

    # 3. ROC Curve
    if len(np.unique(y_test)) > 1:
        fpr_vals, tpr_vals, _ = roc_curve(y_test, y_scores)
        fig, ax = plt.subplots(figsize=(6.5, 4.5))
        ax.plot(fpr_vals, tpr_vals, color="#2563eb", lw=2, label=f"ROC-AUC = {metrics['roc_auc']:.4f}")
        ax.plot([0, 1], [0, 1], linestyle="--", color="gray")
        ax.set_xlabel("False Positive Rate")
        ax.set_ylabel("True Positive Rate")
        ax.set_title("Test ROC Curve")
        ax.legend()
        fig.tight_layout()
        fig.savefig(charts_dir / "roc_curve.png", dpi=150)
        plt.close(fig)

    # 4. Feature Importance
    preprocessor = model.named_steps["preprocessor"]
    classifier = model.named_steps["classifier"]
    feature_names = list(preprocessor.get_feature_names_out())
    importances = classifier.feature_importances_
    order = np.argsort(importances)
    fig, ax = plt.subplots(figsize=(7.5, 4.5))
    ax.barh([feature_names[i] for i in order], importances[order], color="#0d9488")
    ax.set_title("Random Forest Feature Importances")
    ax.set_xlabel("Importance")
    fig.tight_layout()
    fig.savefig(charts_dir / "feature_importance.png", dpi=150)
    plt.close(fig)

    target_report = report_path or (REPORTS_DIR / "model_evaluation.md")
    target_report.parent.mkdir(parents=True, exist_ok=True)
    target_report.write_text(
        "\n".join([
            "# Model Evaluation Report (Untouched Test Set)\n",
            f"- **Model Version**: `{metadata['model_version']}`",
            f"- **Test Rows**: `{len(test_df):,}` (Fraud: `{int(y_test.sum()):,}`)",
            f"- **Selected Decision Threshold**: `{threshold}` (chosen on validation set)",
            f"- **Accuracy**: `{metrics['accuracy']}`",
            f"- **Precision**: `{metrics['precision']}`",
            f"- **Recall**: `{metrics['recall']}`",
            f"- **F1-Score**: `{metrics['f1_score']}`",
            f"- **ROC-AUC**: `{metrics['roc_auc']}`",
            f"- **PR-AUC (Average Precision)**: `{metrics['pr_auc']}`",
            f"- **False Positive Rate**: `{metrics['false_positive_rate']}`",
            f"- **False Negative Rate**: `{metrics['false_negative_rate']}`",
            "\n## Confusion Matrix",
            f"- **True Negatives (TN)**: `{tn:,}`",
            f"- **False Positives (FP)**: `{fp:,}`",
            f"- **False Negatives (FN)**: `{fn:,}`",
            f"- **True Positives (TP)**: `{tp:,}`",
            "\n## Limitations",
            "- Scores represent uncalibrated Random Forest risk scores on synthetic PaySim data.",
            "- Intended for monitoring and analyst review, not automatic transaction blocking.",
        ]) + "\n",
        encoding="utf-8",
    )
    return metrics


if __name__ == "__main__":
    m = evaluate_model()
    print(f"Test evaluation: precision={m['precision']}, recall={m['recall']}, pr_auc={m['pr_auc']}")
