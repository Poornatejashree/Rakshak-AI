import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from typing import List, Dict, Any

class CrimeAnomalyDetector:
    def __init__(self, contamination: float = 0.05):
        self.model = IsolationForest(
            contamination=contamination,
            random_state=42,
            n_estimators=100
        )
        self.trained = False

    def detect_transaction_anomalies(self, transactions: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Takes a list of transaction dicts, extracts features, fits Isolation Forest,
        and returns list of flagged anomalies (dict records).
        """
        if not transactions:
            return []

        df = pd.DataFrame(transactions)
        
        if "transaction_date" in df.columns:
            df["transaction_date"] = pd.to_datetime(df["transaction_date"])
            df["hour"] = df["transaction_date"].dt.hour
            df["day_of_week"] = df["transaction_date"].dt.dayofweek
        else:
            df["hour"] = 12
            df["day_of_week"] = 2

        df["amount"] = df["amount"].astype(float)
        
        feature_cols = ["amount", "hour", "day_of_week"]
        X = df[feature_cols].copy()

        if len(df) < 5:
            # Heuristic fallback for small datasets
            anomalies = []
            for idx, row in df.iterrows():
                rec = row.to_dict()
                if isinstance(rec.get("transaction_date"), pd.Timestamp):
                    rec["transaction_date"] = rec["transaction_date"].isoformat()
                
                is_anomaly = float(rec["amount"]) > 80000.0 or int(rec["hour"]) > 22 or int(rec["hour"]) < 5
                rec["is_anomaly"] = bool(is_anomaly)
                rec["anomaly_score"] = -0.5 if is_anomaly else 0.1
                anomalies.append(rec)
            return anomalies

        # Fit model
        self.model.fit(X)
        self.trained = True

        predictions = self.model.predict(X)
        scores = self.model.decision_function(X)

        anomalies = []
        for idx, row in df.iterrows():
            rec = row.to_dict()
            if isinstance(rec.get("transaction_date"), pd.Timestamp):
                rec["transaction_date"] = rec["transaction_date"].isoformat()
            
            rec["is_anomaly"] = bool(predictions[idx] == -1)
            rec["anomaly_score"] = float(scores[idx])
            anomalies.append(rec)

        return anomalies
