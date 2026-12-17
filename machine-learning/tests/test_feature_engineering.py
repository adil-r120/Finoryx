import pandas as pd

from src.build_features import MODEL_FEATURES, build_feature_frame, create_preprocessor


def test_build_feature_frame_excludes_leakage_and_handles_missing_step():
    df = pd.DataFrame(
        [
            {"amount": 15000.0, "type": " transfer ", "step": 27, "isFraud": 1, "newbalanceOrig": 0.0},
            {"amount": 50.0, "type": "PAYMENT"},
        ]
    )
    features = build_feature_frame(df)

    assert list(features.columns) == MODEL_FEATURES
    assert features.iloc[0]["hour_of_day"] == 3
    assert features.iloc[0]["is_high_amount"] == 1
    assert features.iloc[0]["type"] == "TRANSFER"
    assert features.iloc[1]["hour_of_day"] == 0
    assert features.iloc[1]["is_high_amount"] == 0


def test_preprocessor_handles_unknown_transaction_type():
    train_df = pd.DataFrame([{"amount": 100.0, "type": "TRANSFER", "hour_of_day": 5}])
    unknown_df = pd.DataFrame([{"amount": 200.0, "type": "WIRE_UNKNOWN", "hour_of_day": 10}])

    prep = create_preprocessor()
    prep.fit(build_feature_frame(train_df))
    transformed = prep.transform(build_feature_frame(unknown_df))

    assert transformed.shape[0] == 1
