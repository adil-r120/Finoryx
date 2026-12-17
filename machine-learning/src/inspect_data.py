import hashlib
from pathlib import Path
import pandas as pd

from .config import EXPECTED_COLUMNS, RAW_DATASET_PATH, REPORTS_DIR


def compute_sha256(file_path: Path) -> str:
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            sha256.update(chunk)
    return sha256.hexdigest().upper()


def inspect_dataset(raw_path: Path = RAW_DATASET_PATH, report_path: Path | None = None) -> dict:
    if not raw_path.exists():
        raise FileNotFoundError(f"Raw dataset not found at {raw_path}")

    file_size_bytes = raw_path.stat().st_size
    checksum = compute_sha256(raw_path)

    total_rows = 0
    missing_counts = {col: 0 for col in EXPECTED_COLUMNS}
    fraud_counts = {0: 0, 1: 0}
    type_counts: dict[str, int] = {}
    columns: list[str] = []
    dtypes_str = ""
    amount_min = float("inf")
    amount_max = float("-inf")

    for idx, chunk in enumerate(pd.read_csv(raw_path, chunksize=500_000)):
        if idx == 0:
            columns = list(chunk.columns)
            dtypes_str = ", ".join(f"{c}: {t}" for c, t in chunk.dtypes.items())
        total_rows += len(chunk)
        for col in columns:
            missing_counts[col] = missing_counts.get(col, 0) + int(chunk[col].isna().sum())
        for label, cnt in chunk["isFraud"].value_counts().items():
            fraud_counts[int(label)] = fraud_counts.get(int(label), 0) + int(cnt)
        for tx_type, cnt in chunk["type"].astype(str).value_counts().items():
            type_counts[tx_type] = type_counts.get(tx_type, 0) + int(cnt)
        amount_min = min(amount_min, float(chunk["amount"].min()))
        amount_max = max(amount_max, float(chunk["amount"].max()))

    fraud_total = fraud_counts.get(1, 0)
    fraud_pct = (fraud_total / total_rows * 100.0) if total_rows > 0 else 0.0

    summary = {
        "filename": raw_path.name,
        "file_size_mb": round(file_size_bytes / (1024 * 1024), 2),
        "sha256": checksum,
        "rows": total_rows,
        "columns": columns,
        "column_count": len(columns),
        "missing_counts": missing_counts,
        "fraud_counts": fraud_counts,
        "fraud_percentage": round(fraud_pct, 4),
        "type_counts": type_counts,
        "amount_min": amount_min,
        "amount_max": amount_max,
    }

    target_report = report_path or (REPORTS_DIR / "dataset_summary.md")
    target_report.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        "# PaySim Dataset Inspection Summary\n",
        f"- **Filename**: `{summary['filename']}`",
        f"- **File Size**: `{summary['file_size_mb']} MB`",
        f"- **SHA-256**: `{checksum}`",
        f"- **Total Rows**: `{total_rows:,}`",
        f"- **Columns ({len(columns)})**: `{', '.join(columns)}`",
        f"- **Dtypes**: `{dtypes_str}`",
        f"- **Fraud Labels**: `0` (Legitimate) = `{fraud_counts.get(0, 0):,}`, `1` (Fraud) = `{fraud_total:,}` (`{fraud_pct:.4f}%`)",
        f"- **Amount Range**: `{amount_min:.2f}` to `{amount_max:,.2f}`",
        f"- **Missing Values**: `{missing_counts}`",
        "\n## Transaction Type Distribution",
    ]
    for tx_type, cnt in sorted(type_counts.items(), key=lambda x: -x[1]):
        lines.append(f"- `{tx_type}`: `{cnt:,}`")
    lines.append("\n> **Note**: PaySim is a synthetic mobile-money simulation dataset and is not real banking data.")
    target_report.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return summary


if __name__ == "__main__":
    result = inspect_dataset()
    print(f"Inspected {result['rows']:,} rows, fraud={result['fraud_percentage']}%")
