from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]
PROJECT_ROOT = ML_DIR.parent

DATASETS_DIR = PROJECT_ROOT / "datasets"
RAW_DATASET_PATH = DATASETS_DIR / "raw" / "Financial Datasets For Fraud Detection.csv"
CLEANED_DATASET_PATH = DATASETS_DIR / "cleaned" / "paysim_cleaned.csv"
PROCESSED_DIR = DATASETS_DIR / "processed"
TRAIN_PATH = PROCESSED_DIR / "train.csv"
VALIDATION_PATH = PROCESSED_DIR / "validation.csv"
TEST_PATH = PROCESSED_DIR / "test.csv"

MODELS_DIR = ML_DIR / "models"
MODEL_PATH = MODELS_DIR / "fraud_detection_model.joblib"
METADATA_PATH = MODELS_DIR / "model_metadata.json"

REPORTS_DIR = ML_DIR / "reports"
CHARTS_DIR = REPORTS_DIR / "charts"

EXPECTED_COLUMNS = [
    "step",
    "type",
    "amount",
    "nameOrig",
    "oldbalanceOrg",
    "newbalanceOrig",
    "nameDest",
    "oldbalanceDest",
    "newbalanceDest",
    "isFraud",
    "isFlaggedFraud",
]

SUPPORTED_TRANSACTION_TYPES = ["CASH_IN", "CASH_OUT", "DEBIT", "PAYMENT", "TRANSFER"]
RANDOM_SEED = 42
MODEL_VERSION = "1.0.0"
