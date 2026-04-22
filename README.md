# InsiderShield

**Real-Time Insider Threat Detection System**  
Built with HTML/CSS/JS (frontend) + Flask (backend) + Scikit-learn / XGBoost (ML)

---

## Quick Start

### 1. Open the frontend
```
cd backend
pip install -r requirements.txt
python app.py
```
Then open http://localhost:5000 in your browser.

### 2. Demo credentials
| Role  | Username | Password |
|-------|----------|----------|
| User  | user     | user123  |
| Admin | admin    | admin123 |

### 3. Run the API (optional)
```bash
cd backend
pip install -r requirements.txt
python app.py
```

### 4. Train ML models (optional)
```bash
cd ml
pip install scikit-learn imbalanced-learn xgboost joblib pandas numpy
python train.py
```

### 5. Run tests
```bash
pip install scikit-learn imbalanced-learn xgboost joblib
pytest tests/ -v
```

---

## Project structure

```
InsiderShield/
├── frontend/          HTML + CSS + JS (6 pages for user, admin)
├── backend/           Flask REST API (10 endpoints)
├── ml/                Training pipeline + real-time inference
├── tests/             20 pytest unit tests
└── docs/              Full documentation (DOCUMENTATION.md)
```

See `docs/DOCUMENTATION.md` for the complete reference.

---

## ML models (CERT dataset, SMOTE-balanced)

| Model           | Accuracy |
|-----------------|----------|
| Random Forest   | **97.5%** |
| AdaBoost        | **97.5%** |
| XGBoost         | 96.1%    |
| SVM             | 93.4%    |
| KNN             | 91.0%    |
| Naive Bayes     | 89.3%    |
| Decision Tree   | 88.7%    |
| Logistic Reg.   | 87.2%    |
