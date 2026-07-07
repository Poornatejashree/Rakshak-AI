import xgboost as xgb
import pandas as pd
import numpy as np
from datetime import datetime
from typing import List, Dict, Any, Tuple

class CrimeHotspotPredictor:
    def __init__(self):
        # Lightweight config to ensure quick training and execution
        self.model = xgb.XGBClassifier(
            max_depth=3,
            n_estimators=10,
            learning_rate=0.1,
            eval_metric="logloss"
        )
        self.trained = False

    def prepare_data(self, incidents: List[Dict[str, Any]]) -> Tuple[pd.DataFrame, np.ndarray]:
        """
        Converts list of incident records into features X and target y.
        Incidents should contain: 'datetime', 'category_id', 'district_id', 'latitude', 'longitude'.
        """
        df = pd.DataFrame(incidents)
        if df.empty:
            return pd.DataFrame(), np.array([])

        df["datetime"] = pd.to_datetime(df["datetime"])
        df["hour"] = df["datetime"].dt.hour
        df["day_of_week"] = df["datetime"].dt.dayofweek
        df["month"] = df["datetime"].dt.month

        # Input features
        feature_cols = ["hour", "day_of_week", "month", "category_id", "district_id", "latitude", "longitude"]
        X = df[feature_cols].copy()
        
        # If target column doesn't exist, compute a dynamic target based on geographical frequency
        if "is_hotspot" not in df.columns:
            counts = df.groupby(["district_id", "category_id"])["datetime"].transform("count")
            df["is_hotspot"] = (counts > 1).astype(int)

        y = df["is_hotspot"].values
        return X, y

    def train(self, incidents: List[Dict[str, Any]]) -> bool:
        """
        Trains the XGBoost classifier on incident history.
        """
        X, y = self.prepare_data(incidents)
        if X.empty or len(np.unique(y)) < 2:
            self.trained = False
            return False

        self.model.fit(X, y)
        self.trained = True
        return True

    def predict_hotspot_probability(self, hour: int, day_of_week: int, month: int, category_id: int, district_id: int, latitude: float, longitude: float) -> float:
        """
        Predicts the probability of a hotspot occurring.
        """
        if not self.trained:
            # Static fallback matching typical distribution
            base = 0.25
            if category_id in [1, 5]:  # Homicide or Narcotics
                base += 0.35
            if hour >= 20 or hour <= 4:
                base += 0.20
            return min(0.95, base)

        X_pred = pd.DataFrame([{
            "hour": hour,
            "day_of_week": day_of_week,
            "month": month,
            "category_id": category_id,
            "district_id": district_id,
            "latitude": latitude,
            "longitude": longitude
        }])

        prob = self.model.predict_proba(X_pred)[0][1]
        return float(prob)
