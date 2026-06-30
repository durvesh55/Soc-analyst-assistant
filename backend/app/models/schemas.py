from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from enum import Enum

class UserRole(str, Enum):
    admin = "admin"
    analyst = "analyst"
    viewer = "viewer"

class SeverityLevel(str, Enum):
    low = "Low"
    medium = "Medium"
    high = "High"
    critical = "Critical"

class AlertStatus(str, Enum):
    new = "New"
    investigating = "Investigating"
    contained = "Contained"
    resolved = "Resolved"
    false_positive = "False Positive"

class CaseStatus(str, Enum):
    open = "Open"
    in_progress = "In Progress"
    closed = "Closed"
    escalated = "Escalated"

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, pattern=r'^[a-zA-Z0-9_]+$')
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=2, max_length=100)
    role: UserRole = UserRole.analyst

class UserLogin(BaseModel):
    username: str
    password: str

class AlertCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10)
    severity: SeverityLevel
    source: str = Field(..., min_length=2, max_length=100)
    source_ip: Optional[str] = None
    destination_ip: Optional[str] = None
    affected_assets: Optional[List[str]] = []
    raw_log: Optional[str] = None
    tags: Optional[List[str]] = []

class AlertUpdate(BaseModel):
    status: Optional[AlertStatus] = None
    assigned_to: Optional[str] = None
    severity: Optional[SeverityLevel] = None

class CaseCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10)
    severity: SeverityLevel
    alert_ids: Optional[List[str]] = []
    assigned_to: Optional[str] = None

class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[CaseStatus] = None
    assigned_to: Optional[str] = None
    severity: Optional[SeverityLevel] = None

class NoteCreate(BaseModel):
    content: str = Field(..., min_length=5)
    note_type: str = Field(default="observation")

class ReportCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    case_id: str
    report_type: str = Field(default="incident")
