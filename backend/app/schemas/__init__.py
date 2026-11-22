from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr, Field


# ================= AUTH SCHEMAS =================
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(UserBase):
    id: int
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ChangePassword(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)


# ================= MEDICINE SCHEMAS =================
class MedicineReferenceOut(BaseModel):
    id: int
    document_title: str
    content: str
    source_name: str
    source_url: Optional[str] = None

    class Config:
        from_attributes = True


class MedicineBase(BaseModel):
    brand_name: str
    generic_name: str
    active_ingredients: str
    strength: str
    dosage_form: str
    manufacturer: str
    product_category: str = "Allopathic"
    description: Optional[str] = None
    uses: Optional[str] = None
    storage_info: Optional[str] = None
    warnings: Optional[str] = None
    known_identifiers: Optional[str] = None
    barcode: Optional[str] = None
    source_url: Optional[str] = None
    source_type: Optional[str] = "Official Reference"


class MedicineCreate(MedicineBase):
    pass


class MedicineOut(MedicineBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MedicineDetail(MedicineOut):
    references: List[MedicineReferenceOut] = []


# ================= OCR SCHEMAS =================
class OCRResultOut(BaseModel):
    id: int
    scan_id: int
    raw_text: Optional[str] = None
    detected_brand: Optional[str] = None
    detected_generic: Optional[str] = None
    detected_strength: Optional[str] = None
    mfg_date: Optional[str] = None
    exp_date: Optional[str] = None
    batch_number: Optional[str] = None
    lot_number: Optional[str] = None
    mrp: Optional[str] = None
    manufacturer: Optional[str] = None
    storage_text: Optional[str] = None
    barcode_text: Optional[str] = None
    confidence_scores_json: Optional[str] = "{}"
    is_user_edited: bool = False
    user_edits_json: Optional[str] = "{}"
    created_at: datetime

    class Config:
        from_attributes = True


class OCREditRequest(BaseModel):
    detected_brand: Optional[str] = None
    detected_generic: Optional[str] = None
    detected_strength: Optional[str] = None
    mfg_date: Optional[str] = None
    exp_date: Optional[str] = None
    batch_number: Optional[str] = None
    manufacturer: Optional[str] = None
    mrp: Optional[str] = None


# ================= SCREENING SCHEMAS =================
class CheckItem(BaseModel):
    check: str
    status: str  # passed, warning, failed
    detail: str


class PackagingScreeningOut(BaseModel):
    id: int
    scan_id: int
    overall_verdict: str
    total_checks: int
    passed_checks: int
    warning_checks: int
    failed_checks: int
    summary_explanation: Optional[str] = None
    checks_detail_json: Optional[str] = "[]"
    disclaimer: str
    created_at: datetime

    class Config:
        from_attributes = True


# ================= SCAN SCHEMAS =================
class ScanImageOut(BaseModel):
    id: int
    image_type: str
    original_path: str
    processed_path: Optional[str] = None
    width: Optional[int] = 0
    height: Optional[int] = 0
    blur_score: Optional[float] = 0.0
    contrast_score: Optional[float] = 0.0

    class Config:
        from_attributes = True


class ScanOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    status: str
    medicine_name: Optional[str] = None
    generic_name: Optional[str] = None
    confidence: float
    expiry_status: str
    screening_status: str
    is_demo: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    images: List[ScanImageOut] = []

    class Config:
        from_attributes = True


class ScanDetail(ScanOut):
    ocr_result: Optional[OCRResultOut] = None
    screening: Optional[PackagingScreeningOut] = None
    matched_medicine: Optional[MedicineDetail] = None


# ================= ASSISTANT / CHAT SCHEMAS =================
class ChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    sources_json: Optional[str] = "[]"
    created_at: datetime

    class Config:
        from_attributes = True


class ChatSessionOut(BaseModel):
    id: int
    scan_id: Optional[int] = None
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[ChatMessageOut] = []

    class Config:
        from_attributes = True


class ChatMessageRequest(BaseModel):
    session_id: Optional[int] = None
    scan_id: Optional[int] = None
    content: str


# ================= REPORTS / DASHBOARD SCHEMAS =================
class DashboardStats(BaseModel):
    total_scans: int
    medicines_recognized: int
    expiry_alerts: int
    potential_anomalies: int
    ocr_success_rate: float
    recent_scans: List[ScanOut] = []
    expiry_breakdown: Dict[str, int] = {}
    screening_breakdown: Dict[str, int] = {}
    activity_chart: List[Dict[str, Any]] = []
