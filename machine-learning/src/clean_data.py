from pathlib import Path
import numpy as np
import pandas as pd

from .config import (
    CLEANED_DATASET_PATH,
    EXPECTED_COLUMNS,
    RAW_DATASET_PATH,
    REPORTS_DIR,
    SUPPORTED_TRANSACTION_TYPES,
)


def clean_dataframe(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """
    Validates and cleans a PaySim DataFrame chunk without fabricating financial values
    or removing legitimate high-value/fraudulent outliers.
    """
    missing_cols = [c for c in EXPECTED_COLUMNS if c not in df.columns]
    if missing_cols:
        raise ValueError(f"Missing required columns: {missing_cols}")

    stats = {
        "original_rows": len(df),
        "missing_values": {c: int(df[c].isna().sum()) for c in EXPECTED_COLUMNS},
        "invalid_rows": 0,
        "exact_duplicates_removed": 0,
        "fraud_before": int((df["isFraud"] == 1).sum()) if "isFraud" in df else 0,
    }

    cleaned = df.copy()
    cleaned["type"] = cleaned["type"].astype(str).str.strip().str.upper()
    cleaned["nameOrig"] = cleaned["nameOrig"].astype(str).str.strip()
    cleaned["nameDest"] = cleaned["nameDest"].astype(str).str.strip()

    numeric_cols = ["step", "amount", "oldbalanceOrg", "newbalanceOrig", "oldbalanceDest", "newbalanceDest", "isFraud", "isFlaggedFraud"]
    for col in numeric_cols:
        cleaned[col] = pd.to_numeric(cleaned[col], errors="coerce")

    # Identify invalid rows: nulls in required fields, infinities, negative amounts, invalid steps/labels/types
    finite_mask = np.isfinite(cleaned[numeric_cols]).all(axis=1)
    valid_mask = (
        finite_mask
        & (cleaned["step"] >= 1)
        & (cleaned["amount"] >= 0)
        & (cleaned["isFraud"].isin([0, 1]))
        & (cleaned["type"].isin(SUPPORTED_TRANSACTION_TYPES))
    )

    stats["invalid_rows"] = int((~valid_mask).sum())
    cleaned = cleaned.loc[valid_mask].copy()

    # Only remove exact full-row duplicates; repeated identical-value events at different steps/accounts are preserved
    before_dedup = len(cleaned)
    cleaned = cleaned.drop_duplicates()
    stats["exact_duplicates_removed"] = before_dedup - len(cleaned)

    cleaned["step"] = cleaned["step"].astype(np.int32)
    cleaned["isFraud"] = cleaned["isFraud"].astype(np.int8)
    cleaned["isFlaggedFraud"] = cleaned["isFlaggedFraud"].astype(np.int8)

    stats["cleaned_rows"] = len(cleaned)
    stats["fraud_after"] = int((cleaned["isFraud"] == 1).sum())
    return cleaned, stats


def run_cleaning(
    raw_path: Path = RAW_DATASET_PATH,
    output_path: Path = CLEANED_DATASET_PATH,
    report_path: Path | None = None,
) -> dict:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if output_path.exists():
        output_path.unlink()

    agg = {
        "original_rows": 0,
        "cleaned_rows": 0,
        "invalid_rows": 0,
        "exact_duplicates_removed": 0,
        "fraud_before": 0,
        "fraud_after": 0,
        "missing_values": {c: 0 for c in EXPECTED_COLUMNS},
    }

    first_chunk = True
    for chunk in pd.read_csv(raw_path, chunksize=500_000):
        cleaned_chunk, chunk_stats = clean_dataframe(chunk)
        cleaned_chunk.to_csv(output_path, mode="w" if first_chunk else "a", header=first_chunk, index=False)
        first_chunk = False

        agg["original_rows"] += chunk_stats["original_rows"]
        agg["cleaned_rows"] += chunk_stats["cleaned_rows"]
        agg["invalid_rows"] += chunk_stats["invalid_rows"]
        agg["exact_duplicates_removed"] += chunk_stats["exact_duplicates_removed"]
        agg["fraud_before"] += chunk_stats["fraud_before"]
        agg["fraud_after"] += chunk_stats["fraud_after"]
        for c, v in chunk_stats["missing_values"].items():
            agg["missing_values"][c] += v

    legit_after = agg["cleaned_rows"] - agg["fraud_after"]
    target_report = report_path or (REPORTS_DIR / "data_cleaning_report.md")
    target_report.parent.mkdir(parents=True, exist_ok=True)
    target_report.write_text(
        "\n".join([
            "# PaySim Data Cleaning Report\n",
            f"- **Original Row Count**: `{agg['original_rows']:,}`",
            f"- **Cleaned Row Count**: `{agg['cleaned_rows']:,}`",
            f"- **Original Column Count**: `{len(EXPECTED_COLUMNS)}`",
            f"- **Invalid Records Removed**: `{agg['invalid_rows']:,}`",
            f"- **Exact Duplicate Rows Removed**: `{agg['exact_duplicates_removed']:,}`",
            f"- **Fraud Records Before Cleaning**: `{agg['fraud_before']:,}`",
            f"- **Fraud Records After Cleaning**: `{agg['fraud_after']:,}`",
            f"- **Final Class Distribution**: Legitimate = `{legit_after:,}`, Fraud = `{agg['fraud_after']:,}`",
            f"- **Missing Values Per Column**: `{agg['missing_values']}`",
            "\n## Cleaning Decisions",
            "- Standardized `type`, `nameOrig`, and `nameDest` whitespace/casing.",
            "- Validated finite numeric values, `step >= 1`, `amount >= 0`, `isFraud` in `{0, 1}`, and supported transaction types.",
            "- Preserved high-value transactions and zero-balance rows (never fabricated values or removed valid fraud outliers).",
            "- Removed only exact full-row duplicates rather than dropping legitimate repeated-value transactions.",
        ]) + "\n",
        encoding="utf-8",
    )
    return agg


if __name__ == "__main__":
    summary = run_cleaning()
    print(f"Cleaned rows: {summary['cleaned_rows']:,} / {summary['original_rows']:,}")
