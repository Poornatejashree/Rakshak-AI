from app.schemas.user import UserBase, UserCreate, UserUpdate, UserResponse
from app.schemas.auth import LoginRequest, Token, TokenData
from app.schemas.fir import FIRCreate, FIRUpdate, FIRResponse
from app.schemas.crime import (
    CrimeCategoryCreate, CrimeCategoryUpdate, CrimeCategoryResponse,
    CrimeLocationCreate, CrimeLocationUpdate, CrimeLocationResponse
)
from app.schemas.victim import VictimCreate, VictimUpdate, VictimResponse
from app.schemas.suspect import SuspectCreate, SuspectUpdate, SuspectResponse
from app.schemas.report import ReportCreate, ReportUpdate, ReportResponse
from app.schemas.dashboard import DashboardStatsResponse, CrimeCategoryStats, CrimeTrendItem, HotspotItem
from app.schemas.alert import AlertBase, AlertCreate, AlertUpdate, AlertResponse


