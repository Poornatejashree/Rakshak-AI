import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from datetime import datetime, timedelta
from typing import List, Dict, Any

class CrimeTrendAnalyzer:
    def __init__(self):
        self.model = LinearRegression()

    def analyze_trends(self, crime_dates: List[datetime], forecast_months: int = 6) -> List[Dict[str, Any]]:
        """
        Takes a list of crime incident datetimes, aggregates them monthly,
        fits a linear regression trend, and forecasts future months.
        """
        if not crime_dates:
            # Fallback if no dates are provided
            return []

        # Create a pandas DataFrame
        df = pd.DataFrame({"date": crime_dates})
        df["month_period"] = df["date"].dt.to_period("M")
        
        # Count incidents per month
        monthly_counts = df.groupby("month_period").size().reset_index(name="count")
        monthly_counts = monthly_counts.sort_values("month_period")

        # Convert period to numerical features (index 0, 1, 2...)
        X = np.arange(len(monthly_counts)).reshape(-1, 1)
        y = monthly_counts["count"].values

        if len(X) < 2:
            # Not enough historical months to fit a regression line, project flat
            forecast_results = []
            for item in monthly_counts.itertuples():
                forecast_results.append({
                    "label": item.month_period.strftime("%b %Y"),
                    "incidents": int(item.count),
                    "resolved": int(item.count * 0.7),
                    "is_forecast": False
                })
            
            last_date = crime_dates[-1] if crime_dates else datetime.utcnow()
            for i in range(1, forecast_months + 1):
                future_month = last_date + timedelta(days=30 * i)
                val = int(y[0]) if len(y) > 0 else 10
                forecast_results.append({
                    "label": future_month.strftime("%b %Y"),
                    "incidents": val,
                    "resolved": int(val * 0.7),
                    "is_forecast": True
                })
            return forecast_results

        # Fit model
        self.model.fit(X, y)

        results = []
        for idx, row in enumerate(monthly_counts.itertuples()):
            results.append({
                "label": row.month_period.strftime("%b %Y"),
                "incidents": int(row.count),
                "resolved": int(row.count * 0.7),
                "is_forecast": False
            })

        # Forecast future months
        last_index = X[-1][0]
        last_period = monthly_counts["month_period"].iloc[-1]
        
        for i in range(1, forecast_months + 1):
            future_idx = np.array([[last_index + i]])
            pred_val = max(0, int(self.model.predict(future_idx)[0]))
            future_period = last_period + i
            
            results.append({
                "label": future_period.strftime("%b %Y"),
                "incidents": pred_val,
                "resolved": int(pred_val * 0.75),
                "is_forecast": True
            })

        return results
