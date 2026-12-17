from src.analyze_data import generate_eda_charts
from src.clean_data import run_cleaning
from src.evaluate_model import evaluate_model
from src.inspect_data import inspect_dataset
from src.split_data import run_split
from src.train_model import train_and_save_model


def main() -> None:
    print("1/6 Inspecting raw PaySim dataset...")
    inspect_dataset()
    print("2/6 Cleaning PaySim dataset...")
    run_cleaning()
    print("3/6 Splitting chronologically (70/15/15)...")
    run_split()
    print("4/6 Generating EDA charts...")
    generate_eda_charts()
    print("5/6 Training Random Forest model...")
    train_and_save_model()
    print("6/6 Evaluating on untouched test set...")
    metrics = evaluate_model()
    print(f"Pipeline complete! Test PR-AUC={metrics['pr_auc']}, F1={metrics['f1_score']}")


if __name__ == "__main__":
    main()
