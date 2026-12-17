from pathlib import Path
import pandas as pd

from .config import CLEANED_DATASET_PATH, TEST_PATH, TRAIN_PATH, VALIDATION_PATH


def chronological_split(
    df: pd.DataFrame,
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, dict]:
    """
    Splits data chronologically by `step` without shuffling, keeping all rows
    with the same `step` in the same partition to prevent temporal data leakage.
    """
    ordered = df.sort_values("step", kind="mergesort").reset_index(drop=True)
    n = len(ordered)
    if n == 0:
        raise ValueError("Cannot split an empty dataset.")

    step_counts = ordered.groupby("step", sort=True).size().cumsum()
    train_target = int(n * train_ratio)
    val_target = int(n * (train_ratio + val_ratio))

    train_end_step = int(step_counts[step_counts >= train_target].index[0])
    val_end_step = int(step_counts[step_counts >= val_target].index[0])
    if val_end_step <= train_end_step and len(step_counts) >= 3:
        remaining_steps = step_counts.index[step_counts.index > train_end_step]
        if len(remaining_steps) > 1:
            val_end_step = int(remaining_steps[0])

    train_df = ordered[ordered["step"] <= train_end_step].copy()
    val_df = ordered[(ordered["step"] > train_end_step) & (ordered["step"] <= val_end_step)].copy()
    test_df = ordered[ordered["step"] > val_end_step].copy()

    info = {
        "train_rows": len(train_df),
        "val_rows": len(val_df),
        "test_rows": len(test_df),
        "train_max_step": int(train_df["step"].max()) if len(train_df) else None,
        "val_max_step": int(val_df["step"].max()) if len(val_df) else None,
        "train_fraud": int((train_df["isFraud"] == 1).sum()),
        "val_fraud": int((val_df["isFraud"] == 1).sum()),
        "test_fraud": int((test_df["isFraud"] == 1).sum()),
    }
    return train_df, val_df, test_df, info


def run_split(
    cleaned_path: Path = CLEANED_DATASET_PATH,
    train_path: Path = TRAIN_PATH,
    val_path: Path = VALIDATION_PATH,
    test_path: Path = TEST_PATH,
) -> dict:
    train_path.parent.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(cleaned_path)
    train_df, val_df, test_df, info = chronological_split(df)
    train_df.to_csv(train_path, index=False)
    val_df.to_csv(val_path, index=False)
    test_df.to_csv(test_path, index=False)
    return info


if __name__ == "__main__":
    split_info = run_split()
    print(f"Split complete: {split_info}")
