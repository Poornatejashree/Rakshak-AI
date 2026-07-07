from pydantic import BaseModel
from typing import List, Dict, Any

class StatsOverview(BaseModel):
    totalIncidents: int
    resolvedIncidents: int
    activeInvestigations: int
    criticalAlertsCount: int
    incidentsChangePercent: float
    resolutionRate: float

class CriticalAlertItem(BaseModel):
    id: str
    type: str
    desc: str
    time: str
    severity: str

class RecentLogItem(BaseModel):
    id: int
    actor: str
    action: str
    timestamp: str

class DashboardStatsResponse(BaseModel):
    stats: StatsOverview
    criticalAlerts: List[CriticalAlertItem]
    recentLogs: List[RecentLogItem]

class CrimeCategoryStats(BaseModel):
    category: str
    count: int
    color: str

class CrimeTrendItem(BaseModel):
    label: str
    incidents: int
    resolved: int

class HotspotItem(BaseModel):
    id: int
    lat: float
    lng: float
    intensity: float
    label: str
    riskScore: str
    incidents: int
