import pandas as pd
import numpy as np
from sklearn.cluster import DBSCAN
from typing import List, Dict, Any

class CrimePatternDiscoverer:
    def __init__(self, eps: float = 0.05, min_samples: int = 2):
        self.model = DBSCAN(eps=eps, min_samples=min_samples)
        self.trained = False

    def discover_patterns(self, incidents: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Takes list of incidents, extracts spatial-temporal features,
        runs DBSCAN clustering, and returns incidents with their assigned cluster label.
        - Label -1 indicates noise/no pattern.
        - Non-negative labels indicate crime patterns.
        """
        if not incidents:
            return []

        df = pd.DataFrame(incidents)
        
        if "crime_datetime" in df.columns:
            df["datetime"] = pd.to_datetime(df["crime_datetime"])
            df["hour"] = df["datetime"].dt.hour
        else:
            df["hour"] = 12

        df["hour_normalized"] = df["hour"] / 24.0
        
        feature_cols = ["latitude", "longitude", "hour_normalized"]
        X = df[feature_cols].copy()

        if len(df) < 3:
            patterns = []
            for idx, row in df.iterrows():
                rec = row.to_dict()
                if "crime_datetime" in rec and isinstance(rec["crime_datetime"], pd.Timestamp):
                    rec["crime_datetime"] = rec["crime_datetime"].isoformat()
                rec["pattern_cluster"] = -1
                patterns.append(rec)
            return patterns

        # Fit model
        self.model.fit(X)
        self.trained = True

        labels = self.model.labels_

        patterns = []
        for idx, row in df.iterrows():
            rec = row.to_dict()
            if "crime_datetime" in rec and isinstance(rec["crime_datetime"], pd.Timestamp):
                rec["crime_datetime"] = rec["crime_datetime"].isoformat()
            
            rec["pattern_cluster"] = int(labels[idx])
            patterns.append(rec)

        return patterns
