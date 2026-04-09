from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum
from datetime import datetime


class Verdict(str, Enum):
    VERIFIED = "Verified"
    SUSPICIOUS = "Suspicious"
    LIKELY_FRAUDULENT = "Likely Fraudulent"


class ProjectInput(BaseModel):
    project_name: str = Field(...)
    registry_id: Optional[str] = Field(None)
    developer: Optional[str] = Field(None)
    project_type: Optional[str] = Field(None)
    claimed_credits: Optional[float] = Field(None)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    methodology: Optional[str] = Field(None)
    country: Optional[str] = Field(None)
    document_text: Optional[str] = Field(None)
    ndvi_data: Optional[dict] = Field(None)


class RegistryResult(BaseModel):
    registry_name: str
    is_registered: bool
    registered_credits: Optional[float] = None
    status: Optional[str] = None
    is_retired: bool = False
    double_counting_risk: bool = False
    details: str = ""
    red_flags: list[str] = []


class DocumentResult(BaseModel):
    greenwashing_score: float = Field(0, ge=0, le=1)
    calculation_consistent: bool = True
    vague_language_count: int = 0
    contradictions: list[str] = []
    flagged_phrases: list[str] = []
    red_flags: list[str] = []
    details: str = ""


class NewsResult(BaseModel):
    articles_found: int = 0
    controversies: list[dict] = []
    fraud_allegations: bool = False
    legal_disputes: bool = False
    regulatory_actions: bool = False
    red_flags: list[str] = []
    details: str = ""


class GeospatialResult(BaseModel):
    land_use_match: bool = True
    detected_land_use: str = ""
    claimed_land_use: str = ""
    nearby_features: list[str] = []
    red_flags: list[str] = []
    details: str = ""


class NDVIInput(BaseModel):
    mean_ndvi: Optional[float] = None
    ndvi_trend: Optional[str] = None
    anomaly_detected: bool = False
    anomaly_details: Optional[str] = None
    confidence: Optional[float] = None


class NDVIResult(BaseModel):
    available: bool = False
    mean_ndvi: Optional[float] = None
    min_ndvi: Optional[float] = None
    max_ndvi: Optional[float] = None
    ndvi_trend: Optional[str] = None
    anomaly_detected: bool = False
    anomaly_details: Optional[str] = None
    confidence: Optional[float] = None
    data_points: int = 0
    vegetation_health: Optional[str] = None
    matches_project_type: bool = True
    vegetation_mismatch: Optional[str] = None
    time_series: list[dict] = []
    monthly_series: list[dict] = []
    error: Optional[str] = None


class CredibilityReport(BaseModel):
    project_name: str
    credibility_score: int = Field(..., ge=0, le=100)
    verdict: Verdict
    red_flags: list[str]
    summary: str
    registry_result: Optional[RegistryResult] = None
    document_result: Optional[DocumentResult] = None
    news_result: Optional[NewsResult] = None
    geospatial_result: Optional[GeospatialResult] = None
    ndvi_result: Optional[NDVIResult] = None
    ndvi_incorporated: bool = False
    analyzed_at: datetime = Field(default_factory=datetime.utcnow)
