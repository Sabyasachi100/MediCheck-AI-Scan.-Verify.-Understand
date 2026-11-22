from app.core.database import SessionLocal
from app.api.v1.auth import login
from app.api.v1.medicines import list_medicines, get_medicine
from app.api.v1.scans import create_scan, list_scans
from app.api.v1.reports import get_dashboard_stats
from app.schemas import UserLogin
from app.ai.ocr.expiry_classifier import ExpiryClassifier
from app.ai.ocr.field_extractor import OCRFieldExtractor
from app.ai.anomaly.screening_engine import PackagingScreeningEngine
from app.ai.assistant.rag_service import RAGAssistantService


def test_auth_login():
    db = SessionLocal()
    try:
        req = UserLogin(email="demo@medicheck.ai", password="Demo@123")
        res = login(req, db)
        assert res["access_token"] is not None
        assert res["user"].email == "demo@medicheck.ai"
        assert res["user"].role == "user"
    finally:
        db.close()


def test_medicines_list():
    db = SessionLocal()
    try:
        meds = list_medicines(search="Dolo", db=db)
        assert len(meds) >= 1
        assert "Dolo 650" in meds[0].brand_name

        med_detail = get_medicine(meds[0].id, db)
        assert med_detail.brand_name == "Dolo 650"
        assert len(med_detail.references) >= 1
    finally:
        db.close()


def test_ocr_field_extractor():
    sample_text = "DOLO 650 Paracetamol Tablets IP 650 mg B.No. DL9821 MFG. 04/2025 EXP. 03/2028 M.R.P. Rs. 34.15 Mfg by Micro Labs Ltd"
    fields = OCRFieldExtractor.extract_fields(sample_text)
    assert fields["batch_number"] == "DL9821"
    assert fields["exp_date"] == "03/2028"
    assert fields["mfg_date"] == "04/2025"
    assert "650" in fields["detected_strength"]
    assert "34.15" in fields["mrp"]


def test_expiry_classifier():
    valid = ExpiryClassifier.classify("12/2029")
    assert valid["status"] == "valid"

    expired = ExpiryClassifier.classify("01/2020")
    assert expired["status"] == "expired"

    unknown = ExpiryClassifier.classify(None)
    assert unknown["status"] == "unknown"


def test_packaging_screening():
    fields = {
        "batch_number": "DL9821",
        "exp_date": "03/2028",
        "mfg_date": "04/2025",
        "detected_strength": "650 mg",
        "manufacturer": "Micro Labs Ltd"
    }
    res = PackagingScreeningEngine.screen_package(fields, matched_medicine=None, blur_score=150.0)
    assert res["overall_verdict"] == "No obvious inconsistency detected"
    assert res["passed_checks"] >= 4
    assert res["failed_checks"] == 0


def test_create_scan_pipeline():
    db = SessionLocal()
    try:
        scan = create_scan(file=None, demo_sample="dolo", current_user=None, db=db)
        assert "dolo" in scan.medicine_name.lower()
        assert scan.status == "completed"
        assert scan.expiry_status == "valid"
        assert scan.ocr_result is not None
        assert scan.screening is not None
    finally:
        db.close()


def test_rag_assistant():
    db = SessionLocal()
    try:
        rag = RAGAssistantService.answer_query(
            db=db,
            user_message="What is Dolo 650 used for?",
            medicine_id=1
        )
        assert rag["response"] is not None
        assert len(rag["sources"]) >= 1
    finally:
        db.close()


def test_reports_dashboard():
    db = SessionLocal()
    try:
        stats = get_dashboard_stats(db)
        assert stats.total_scans >= 1
        assert stats.medicines_recognized >= 1
        assert len(stats.activity_chart) == 7
    finally:
        db.close()
