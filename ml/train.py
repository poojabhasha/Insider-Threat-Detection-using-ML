"""
ml/train.py
===========
InsiderShield — ML Training Pipeline
Trains 8 classifiers on the CERT insider-threat dataset (or synthetic data),
applies SMOTE for class-imbalance handling, evaluates, and saves models.

Requirements:
    pip install scikit-learn imbalanced-learn xgboost joblib pandas numpy
"""

import os
import numpy as np
import pandas as pd
import joblib
from datetime import datetime

from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing   import LabelEncoder, StandardScaler
from sklearn.metrics         import (accuracy_score, precision_score,
                                      recall_score, f1_score, classification_report)
from sklearn.linear_model    import LogisticRegression
from sklearn.tree            import DecisionTreeClassifier
from sklearn.ensemble        import RandomForestClassifier, AdaBoostClassifier
from sklearn.svm             import SVC
from sklearn.neighbors       import KNeighborsClassifier
from sklearn.naive_bayes     import GaussianNB
from xgboost                 import XGBClassifier
from imblearn.over_sampling  import SMOTE

# ── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR   = os.path.join(BASE_DIR, "saved_models")
ENCODER_DIR = os.path.join(BASE_DIR, "saved_encoders")
os.makedirs(MODEL_DIR,   exist_ok=True)
os.makedirs(ENCODER_DIR, exist_ok=True)

# ── Synthetic dataset generator (used when real CERT data is unavailable) ────

def generate_synthetic_cert_data(n_samples: int = 5000) -> pd.DataFrame:
    """
    Generates a synthetic dataset mimicking the CERT 5.2 insider-threat dataset.
    Features are based on described behavioral attributes in the abstract.
    """
    np.random.seed(42)
    n_normal  = int(n_samples * 0.95)
    n_threat  = n_samples - n_normal

    def make_rows(n, threat: bool):
        return pd.DataFrame({
            "login_count":        np.random.randint(1, 5 if not threat else 15, n),
            "after_hours_logins": np.random.randint(0, 1 if not threat else 6, n),
            "file_access_count":  np.random.randint(5, 50 if not threat else 300, n),
            "usb_events":         np.random.randint(0, 1 if not threat else 5, n),
            "email_count":        np.random.randint(5, 30 if not threat else 80, n),
            "large_attachments":  np.random.randint(0, 2 if not threat else 10, n),
            "data_volume_mb":     np.random.uniform(1, 100 if not threat else 1500, n),
            "privilege_changes":  np.random.randint(0, 1 if not threat else 4, n),
            "failed_logins":      np.random.randint(0, 2 if not threat else 8, n),
            "vpn_anomaly":        np.random.randint(0, 1 if not threat else 3, n),
            "print_count":        np.random.randint(0, 5 if not threat else 20, n),
            "label":              [1 if threat else 0] * n,
        })

    df = pd.concat([make_rows(n_normal, False), make_rows(n_threat, True)], ignore_index=True)
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    return df


def load_dataset(csv_path: str = None) -> pd.DataFrame:
    """Load real CERT CSV or fall back to synthetic data."""
    if csv_path and os.path.exists(csv_path):
        print(f"[INFO] Loading dataset from {csv_path}")
        df = pd.read_csv(csv_path, low_memory=False)
    else:
        print("[INFO] Real dataset not found — using synthetic CERT-like data.")
        df = generate_synthetic_cert_data(n_samples=5000)
    return df


def preprocess(df: pd.DataFrame):
    """
    Preprocess dataframe:
    - Drop NaNs
    - Label-encode categorical columns
    - StandardScale numeric features
    - Apply SMOTE to balance classes
    """
    df = df.dropna()
    cat_cols = df.select_dtypes(include=["object"]).columns.tolist()
    cat_cols = [c for c in cat_cols if c != "label"]

    encoders = {}
    for col in cat_cols:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col].astype(str))
        encoders[col] = le
        joblib.dump(le, os.path.join(ENCODER_DIR, f"{col}_encoder.pkl"))

    X = df.drop("label", axis=1).values
    y = df["label"].values

    scaler = StandardScaler()
    X      = scaler.fit_transform(X)
    joblib.dump(scaler, os.path.join(ENCODER_DIR, "scaler.pkl"))

    print(f"[INFO] Class distribution before SMOTE: {dict(zip(*np.unique(y, return_counts=True)))}")
    sm   = SMOTE(random_state=42)
    X, y = sm.fit_resample(X, y)
    print(f"[INFO] Class distribution after  SMOTE: {dict(zip(*np.unique(y, return_counts=True)))}")

    return train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)


def get_models() -> dict:
    return {
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
        "Decision Tree":       DecisionTreeClassifier(random_state=42),
        "Random Forest":       RandomForestClassifier(n_estimators=100, random_state=42),
        "AdaBoost":            AdaBoostClassifier(n_estimators=100, random_state=42),
        "SVM":                 SVC(kernel="rbf", probability=True, random_state=42),
        "KNN":                 KNeighborsClassifier(n_neighbors=5),
        "Naive Bayes":         GaussianNB(),
        "XGBoost":             XGBClassifier(use_label_encoder=False,
                                              eval_metric="logloss", random_state=42),
    }


def train_and_evaluate(csv_path: str = None) -> dict:
    """Full training pipeline. Returns dict of results."""
    df = load_dataset(csv_path)
    X_train, X_test, y_train, y_test = preprocess(df)

    results = {}
    models  = get_models()

    print("\n" + "="*60)
    print(f"{'Model':<22} {'Acc':>7} {'Prec':>7} {'Rec':>7} {'F1':>7}")
    print("="*60)

    for name, model in models.items():
        model.fit(X_train, y_train)
        preds = model.predict(X_test)

        acc  = accuracy_score(y_test,  preds)
        prec = precision_score(y_test, preds, zero_division=0)
        rec  = recall_score(y_test,    preds, zero_division=0)
        f1   = f1_score(y_test,        preds, zero_division=0)

        results[name] = {
            "accuracy":  round(acc  * 100, 2),
            "precision": round(prec * 100, 2),
            "recall":    round(rec  * 100, 2),
            "f1_score":  round(f1   * 100, 2),
        }

        print(f"{name:<22} {acc*100:>6.2f}% {prec*100:>6.2f}% {rec*100:>6.2f}% {f1*100:>6.2f}%")

        safe_name = name.replace(" ", "_")
        joblib.dump(model, os.path.join(MODEL_DIR, f"{safe_name}.pkl"))

    print("="*60)
    print(f"[INFO] Models saved to {MODEL_DIR}/")
    return results


def predict_single(features: dict, model_name: str = "Random_Forest") -> dict:
    """
    Run inference on a single feature dict.
    features: dict of {feature_name: value, ...}
    """
    scaler_path = os.path.join(ENCODER_DIR, "scaler.pkl")
    model_path  = os.path.join(MODEL_DIR,   f"{model_name}.pkl")

    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model not found: {model_path}. Run train_and_evaluate() first.")

    scaler = joblib.load(scaler_path)
    model  = joblib.load(model_path)

    X = np.array(list(features.values())).reshape(1, -1)
    X = scaler.transform(X)

    prediction = model.predict(X)[0]
    confidence = model.predict_proba(X)[0][int(prediction)] * 100

    return {
        "label":      int(prediction),
        "is_threat":  bool(prediction),
        "confidence": round(confidence, 2),
        "model":      model_name,
        "timestamp":  datetime.now().isoformat(),
    }


if __name__ == "__main__":
    results = train_and_evaluate()
    print("\n[DONE] Training complete. Summary:")
    for model, metrics in results.items():
        print(f"  {model}: Accuracy={metrics['accuracy']}%, F1={metrics['f1_score']}%")
