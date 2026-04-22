"""
ml/predict.py
=============
InsiderShield — Real-time inference module
Called by the Flask API to score incoming user-behaviour events.
"""

import os
import numpy as np
import joblib

BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR   = os.path.join(BASE_DIR, "saved_models")
ENCODER_DIR = os.path.join(BASE_DIR, "saved_encoders")

FEATURE_ORDER = [
    "login_count", "after_hours_logins", "file_access_count",
    "usb_events", "email_count", "large_attachments",
    "data_volume_mb", "privilege_changes", "failed_logins",
    "vpn_anomaly", "print_count"
]

RISK_THRESHOLDS = {"high": 75, "medium": 50, "low": 0}


def _load_model(model_name: str = "Random_Forest"):
    path = os.path.join(MODEL_DIR, f"{model_name}.pkl")
    if not os.path.exists(path):
        raise FileNotFoundError(
            f"Model '{model_name}' not found at {path}. "
            "Run ml/train.py first."
        )
    return joblib.load(path)


def _load_scaler():
    path = os.path.join(ENCODER_DIR, "scaler.pkl")
    if not os.path.exists(path):
        raise FileNotFoundError("Scaler not found. Run ml/train.py first.")
    return joblib.load(path)


def score_user_event(features: dict, model_name: str = "Random_Forest") -> dict:
    """
    Score a single user-behaviour feature vector.

    Parameters
    ----------
    features : dict
        Keys must match FEATURE_ORDER. Missing keys default to 0.
    model_name : str
        Filename stem in saved_models/, e.g. 'Random_Forest', 'AdaBoost'.

    Returns
    -------
    dict with keys: is_threat, risk_score (0-100), severity, confidence, model
    """
    scaler = _load_scaler()
    model  = _load_model(model_name)

    vec = np.array([features.get(f, 0) for f in FEATURE_ORDER], dtype=float)
    vec_scaled = scaler.transform(vec.reshape(1, -1))

    prediction   = int(model.predict(vec_scaled)[0])
    probabilities= model.predict_proba(vec_scaled)[0]
    threat_prob  = float(probabilities[1]) if len(probabilities) > 1 else float(probabilities[0])
    risk_score   = round(threat_prob * 100, 1)

    if risk_score >= RISK_THRESHOLDS["high"]:
        severity = "high"
    elif risk_score >= RISK_THRESHOLDS["medium"]:
        severity = "medium"
    else:
        severity = "low"

    return {
        "is_threat":  bool(prediction),
        "risk_score": risk_score,
        "severity":   severity,
        "confidence": round(threat_prob * 100, 2),
        "model":      model_name,
    }


def batch_score(events: list, model_name: str = "Random_Forest") -> list:
    """
    Score a list of feature dicts in batch.

    Parameters
    ----------
    events : list[dict]
    model_name : str

    Returns
    -------
    list[dict] — same order as input, each with score fields added
    """
    scaler = _load_scaler()
    model  = _load_model(model_name)

    matrix = np.array(
        [[ev.get(f, 0) for f in FEATURE_ORDER] for ev in events],
        dtype=float
    )
    matrix_scaled = scaler.transform(matrix)
    predictions   = model.predict(matrix_scaled)
    probabilities = model.predict_proba(matrix_scaled)

    results = []
    for ev, pred, probs in zip(events, predictions, probabilities):
        threat_prob = float(probs[1]) if len(probs) > 1 else float(probs[0])
        risk_score  = round(threat_prob * 100, 1)
        severity    = "high" if risk_score >= 75 else "medium" if risk_score >= 50 else "low"
        results.append({**ev, "is_threat": bool(pred), "risk_score": risk_score,
                        "severity": severity, "confidence": round(threat_prob * 100, 2),
                        "model": model_name})
    return results


# ── Demo run ─────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    sample_normal = {
        "login_count": 3, "after_hours_logins": 0, "file_access_count": 20,
        "usb_events": 0,  "email_count": 10,         "large_attachments": 0,
        "data_volume_mb": 15, "privilege_changes": 0, "failed_logins": 1,
        "vpn_anomaly": 0, "print_count": 2
    }
    sample_threat = {
        "login_count": 12, "after_hours_logins": 5, "file_access_count": 280,
        "usb_events": 4,   "email_count": 70,        "large_attachments": 9,
        "data_volume_mb": 1200, "privilege_changes": 3, "failed_logins": 7,
        "vpn_anomaly": 2,  "print_count": 18
    }
    try:
        print("Normal user:", score_user_event(sample_normal))
        print("Threat user:", score_user_event(sample_threat))
    except FileNotFoundError as e:
        print(f"[ERROR] {e}")
