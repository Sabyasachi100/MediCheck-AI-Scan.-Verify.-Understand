from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, Text, ForeignKey, Float
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(String(50), default="user", nullable=False)  # 'user', 'admin'
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    scans = relationship("Scan", back_populates="user", cascade="all, delete-orphan")
    chat_sessions = relationship("ChatSession", back_populates="user", cascade="all, delete-orphan")


class Medicine(Base):
    __tablename__ = "medicines"

    id = Column(Integer, primary_key=True, index=True)
    brand_name = Column(String(255), index=True, nullable=False)
    generic_name = Column(String(255), index=True, nullable=False)
    active_ingredients = Column(Text, nullable=False)
    strength = Column(String(100), nullable=False)  # e.g., '500 mg', '250 mg/5ml'
    dosage_form = Column(String(100), nullable=False)  # e.g., 'Tablet', 'Capsule', 'Syrup'
    manufacturer = Column(String(255), index=True, nullable=False)
    product_category = Column(String(100), default="Allopathic", nullable=False)
    description = Column(Text, nullable=True)
    uses = Column(Text, nullable=True)
    storage_info = Column(Text, nullable=True)
    warnings = Column(Text, nullable=True)
    known_identifiers = Column(Text, nullable=True)  # JSON or comma-separated
    barcode = Column(String(100), index=True, nullable=True)
    source_url = Column(String(500), nullable=True)
    source_type = Column(String(100), default="Official Reference / CDSCO / Pharmacopeia")
    source_last_updated = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    references = relationship("MedicineReference", back_populates="medicine", cascade="all, delete-orphan")


class MedicineReference(Base):
    __tablename__ = "medicine_references"

    id = Column(Integer, primary_key=True, index=True)
    medicine_id = Column(Integer, ForeignKey("medicines.id"), nullable=False)
    document_title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    source_name = Column(String(255), nullable=False)
    source_url = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    medicine = relationship("Medicine", back_populates="references")


class Scan(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(50), default="completed", nullable=False)  # pending, processing, completed, failed
    medicine_name = Column(String(255), index=True, nullable=True)
    generic_name = Column(String(255), nullable=True)
    confidence = Column(Float, default=0.0, nullable=False)
    expiry_status = Column(String(50), default="unknown", nullable=False)  # valid, expiring_soon, expired, unknown
    screening_status = Column(String(50), default="insufficient_information", nullable=False)
    # no_inconsistency, potential_inconsistency, insufficient_information, manual_verification_recommended
    is_demo = Column(Boolean, default=False, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", back_populates="scans")
    images = relationship("ScanImage", back_populates="scan", cascade="all, delete-orphan")
    ocr_result = relationship("OCRResult", back_populates="scan", uselist=False, cascade="all, delete-orphan")
    screening = relationship("PackagingScreening", back_populates="scan", uselist=False, cascade="all, delete-orphan")
    chat_sessions = relationship("ChatSession", back_populates="scan", cascade="all, delete-orphan")


class ScanImage(Base):
    __tablename__ = "scan_images"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id"), nullable=False)
    image_type = Column(String(50), default="front", nullable=False)  # front, back, side
    original_path = Column(String(500), nullable=False)
    processed_path = Column(String(500), nullable=True)
    width = Column(Integer, default=0)
    height = Column(Integer, default=0)
    blur_score = Column(Float, default=0.0)  # Laplacian variance
    contrast_score = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    scan = relationship("Scan", back_populates="images")


class OCRResult(Base):
    __tablename__ = "ocr_results"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id"), nullable=False, unique=True)
    raw_text = Column(Text, nullable=True)
    detected_brand = Column(String(255), nullable=True)
    detected_generic = Column(String(255), nullable=True)
    detected_strength = Column(String(100), nullable=True)
    mfg_date = Column(String(100), nullable=True)
    exp_date = Column(String(100), nullable=True)
    batch_number = Column(String(100), nullable=True)
    lot_number = Column(String(100), nullable=True)
    mrp = Column(String(100), nullable=True)
    manufacturer = Column(String(255), nullable=True)
    storage_text = Column(Text, nullable=True)
    barcode_text = Column(String(100), nullable=True)
    confidence_scores_json = Column(Text, default="{}")
    is_user_edited = Column(Boolean, default=False)
    user_edits_json = Column(Text, default="{}")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    scan = relationship("Scan", back_populates="ocr_result")


class PackagingScreening(Base):
    __tablename__ = "packaging_screenings"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id"), nullable=False, unique=True)
    overall_verdict = Column(String(100), nullable=False)
    # No obvious inconsistency detected, Potential inconsistency detected, Insufficient information, Manual verification recommended
    total_checks = Column(Integer, default=0)
    passed_checks = Column(Integer, default=0)
    warning_checks = Column(Integer, default=0)
    failed_checks = Column(Integer, default=0)
    summary_explanation = Column(Text, nullable=True)
    checks_detail_json = Column(Text, default="[]")
    disclaimer = Column(
        Text,
        default="Screening is for packaging consistency check only. It does not certify chemical composition or genuine authentication."
    )
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    scan = relationship("Scan", back_populates="screening")


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    scan_id = Column(Integer, ForeignKey("scans.id"), nullable=True)
    title = Column(String(255), default="Medicine Consultation", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", back_populates="chat_sessions")
    scan = relationship("Scan", back_populates="chat_sessions")
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False)
    role = Column(String(50), nullable=False)  # user, assistant, system
    content = Column(Text, nullable=False)
    sources_json = Column(Text, default="[]")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    session = relationship("ChatSession", back_populates="messages")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(String(100), nullable=True)
    details_json = Column(Text, default="{}")
    ip_address = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
