import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from typing import List, Dict, Any

class CrimeRiskScorer:
    def __init__(self):
        self.scaler = MinMaxScaler(feature_range=(10.0, 98.0))
        self.severity_weights = {
            "Homicide": 10.0,
            "Kidnapping": 8.5,
            "Robbery": 7.0,
            "Narcotics": 6.0,
            "Assault": 5.0,
            "Burglary": 4.0,
            "Cybercrime": 3.0,
            "Fraud": 3.0
        }

    def compute_risk_scores(self, incidents: List[Dict[str, Any]], locations: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Computes scaled risk scores (10-98) for each location using historical crime occurrences and severity.
        incidents: List of dicts containing: 'location_id', 'category_name'
        locations: List of dicts representing locations containing: 'location_id'
        """
        if not locations:
            return []

        loc_df = pd.DataFrame(locations)
        
        if not incidents:
            loc_df["risk_score"] = 25.0
            return loc_df.to_dict(orient="records")

        inc_df = pd.DataFrame(incidents)
        
        # Add weights based on severity
        inc_df["weight"] = inc_df["category_name"].map(self.severity_weights).fillna(3.0)
        location_raw_scores = inc_df.groupby("location_id")["weight"].sum().reset_index(name="raw_score")
        
        # Merge with locations
        merged_df = loc_df.merge(location_raw_scores, on="location_id", how="left")
        merged_df["raw_score"] = merged_df["raw_score"].fillna(0.0)

        # Scale raw scores
        raw_vals = merged_df["raw_score"].values.reshape(-1, 1)
        
        if np.max(raw_vals) > np.min(raw_vals):
            scaled_vals = self.scaler.fit_transform(raw_vals)
            merged_df["risk_score"] = scaled_vals.flatten()
        else:
            merged_df["risk_score"] = 45.0

        merged_df["risk_score"] = merged_df["risk_score"].round(1)
        
        if "raw_score" in merged_df.columns:
            merged_df = merged_df.drop(columns=["raw_score"])

        return merged_df.to_dict(orient="records")
PostgresSeverityWeights = {
    1: 10.0, # Homicide
    2: 7.0,  # Robbery
    3: 5.0,  # Assault
    4: 4.0,  # Burglary
    5: 6.0,  # Narcotics
    6: 3.0,  # Cybercrime
    7: 8.5,  # Kidnapping
    8: 3.0   # Fraud
}
