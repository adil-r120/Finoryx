from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

from .config import CHARTS_DIR, TRAIN_PATH


def generate_eda_charts(train_path: Path = TRAIN_PATH, charts_dir: Path = CHARTS_DIR) -> list[str]:
    charts_dir.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid")
    df = pd.read_csv(train_path)
    saved: list[str] = []

    # 1. Fraud vs Legitimate Distribution
    fig, ax = plt.subplots(figsize=(7, 4.5))
    counts = df["isFraud"].value_counts().sort_index()
    labels = ["Legitimate (0)", "Fraud (1)"]
    bars = ax.bar(labels, [counts.get(0, 0), counts.get(1, 0)], color=["#2563eb", "#dc2626"])
    ax.set_yscale("log")
    ax.set_title("Training Set: Fraud vs Legitimate Transactions (Log Scale)")
    ax.set_ylabel("Transaction Count (log)")
    for bar, val in zip(bars, [counts.get(0, 0), counts.get(1, 0)]):
        pct = val / len(df) * 100.0
        ax.text(bar.get_x() + bar.get_width() / 2, val, f"{val:,} ({pct:.3f}%)", ha="center", va="bottom", fontsize=9)
    p1 = charts_dir / "fraud_distribution.png"
    fig.tight_layout()
    fig.savefig(p1, dpi=150)
    plt.close(fig)
    saved.append(p1.name)

    # 2. Transaction Type Distribution
    fig, ax = plt.subplots(figsize=(8, 4.5))
    type_counts = df["type"].value_counts()
    ax.bar(type_counts.index, type_counts.values, color="#0d9488")
    ax.set_title("Training Set: Transaction Type Distribution")
    ax.set_ylabel("Transaction Count")
    ax.set_xlabel("Transaction Type")
    p2 = charts_dir / "transaction_types.png"
    fig.tight_layout()
    fig.savefig(p2, dpi=150)
    plt.close(fig)
    saved.append(p2.name)

    # 3. Transaction Amount Distribution (log1p)
    fig, ax = plt.subplots(figsize=(8, 4.5))
    legit_sample = np.log1p(df.loc[df["isFraud"] == 0, "amount"].sample(min(200_000, int((df["isFraud"] == 0).sum())), random_state=42))
    fraud_vals = np.log1p(df.loc[df["isFraud"] == 1, "amount"])
    ax.hist(legit_sample, bins=50, alpha=0.6, density=True, label="Legitimate", color="#2563eb")
    ax.hist(fraud_vals, bins=50, alpha=0.6, density=True, label="Fraud", color="#dc2626")
    ax.set_title("Transaction Amount Distribution (log1p(amount))")
    ax.set_xlabel("log1p(Amount)")
    ax.set_ylabel("Density")
    ax.legend()
    p3 = charts_dir / "transaction_amounts.png"
    fig.tight_layout()
    fig.savefig(p3, dpi=150)
    plt.close(fig)
    saved.append(p3.name)

    # 4. Fraud by Transaction Type
    fig, ax = plt.subplots(figsize=(8, 4.5))
    fraud_by_type = df.groupby("type")["isFraud"].sum().sort_values(ascending=False)
    ax.bar(fraud_by_type.index, fraud_by_type.values, color="#dc2626")
    ax.set_title("Fraud Count by Transaction Type (Training Set)")
    ax.set_ylabel("Fraudulent Transactions")
    ax.set_xlabel("Transaction Type")
    p4 = charts_dir / "fraud_by_transaction_type.png"
    fig.tight_layout()
    fig.savefig(p4, dpi=150)
    plt.close(fig)
    saved.append(p4.name)

    # 5. Correlation Heatmap (numerical columns in training set)
    fig, ax = plt.subplots(figsize=(8, 6))
    corr_cols = ["step", "amount", "oldbalanceOrg", "newbalanceOrig", "oldbalanceDest", "newbalanceDest", "isFraud"]
    corr = df[corr_cols].sample(min(300_000, len(df)), random_state=42).corr()
    sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", ax=ax)
    ax.set_title("Feature Correlation Heatmap (Training Set)")
    p5 = charts_dir / "correlation_heatmap.png"
    fig.tight_layout()
    fig.savefig(p5, dpi=150)
    plt.close(fig)
    saved.append(p5.name)

    return saved


if __name__ == "__main__":
    charts = generate_eda_charts()
    print(f"Generated EDA charts: {charts}")
