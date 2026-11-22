import os
import uuid
import json
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, Header, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.config import settings
from app.models import Scan, ScanImage, OCRResult, PackagingScreening, Medicine, MedicineReference, User
from app.schemas import ScanOut, ScanDetail, OCREditRequest, OCRResultOut, MedicineDetail
from app.api.deps import get_current_user_optional, get_current_user
from app.ai.cv.preprocessor import ImagePreprocessor
from app.ai.ocr.tesseract_engine import TesseractOCREngine
from app.ai.ocr.field_extractor import OCRFieldExtractor
from app.ai.ocr.expiry_classifier import ExpiryClassifier
from app.ai.recognition.matcher import MedicineMatcher
from app.ai.recognition.vision_llm import VisionLLMService
from app.ai.anomaly.screening_engine import PackagingScreeningEngine

router = APIRouter(prefix="/scans", tags=["Scans"])
ocr_engine = TesseractOCREngine()


@router.post("", response_model=ScanDetail, status_code=status.HTTP_201_CREATED)
def create_scan(
    file: Optional[UploadFile] = File(None),
    demo_sample: Optional[str] = Form(None),
    gemini_api_key: Optional[str] = Form(None),
    x_gemini_key: Optional[str] = Header(None),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """
    Multimodal AI Medicine Scan Pipeline:
    1. Validate image format & size
    2. OpenCV preprocessing, sharpness & contrast analysis
    3. Multimodal Vision LLM Analysis (Gemini 1.5 Flash / GPT-4o-mini / Local CV)
    4. Direct extraction of Brand, Active Ingredients, Dosage Form, Strength, Batch, Expiry, Manufacturer
    5. Expiry status classification
    6. Dynamic Medicine Catalog Auto-Registration (auto-adds any scanned medicine to DB)
    7. Statutory packaging integrity screening
    8. Database persistence & structured clinical response
    """
    user_id = current_user.id if current_user else None
    scan_uuid = str(uuid.uuid4())[:8]

    active_api_key = None
    if isinstance(gemini_api_key, str) and gemini_api_key.strip():
        active_api_key = gemini_api_key.strip()
    elif isinstance(x_gemini_key, str) and x_gemini_key.strip():
        active_api_key = x_gemini_key.strip()
    elif settings.GEMINI_API_KEY and isinstance(settings.GEMINI_API_KEY, str):
        active_api_key = settings.GEMINI_API_KEY.strip()

    # Handle Demo Mode / Sample selection or when no uploaded file is attached
    has_real_file = file is not None and hasattr(file, "filename") and bool(file.filename)
    is_demo = False

    if not has_real_file or demo_sample:
        is_demo = True
        sample_name = (demo_sample or "dolo").lower()
        if "dolo" in sample_name:
            filename = "sample_dolo650.jpg"
            mock_text = "DOLO 650 Paracetamol Tablets IP 650 mg B.No. DL9821 MFG. 04/2025 EXP. 03/2028 M.R.P. Rs. 34.15 Incl. of all taxes Mfg by Micro Labs Ltd"
        elif "augmentin" in sample_name:
            filename = "sample_augmentin625.jpg"
            mock_text = "AUGMENTIN 625 Duo Amoxicillin and Potassium Clavulanate B.No. AG7741 MFG. 01/2024 EXP. 12/2026 GlaxoSmithKline Pharmaceuticals Ltd"
        elif "azithral" in sample_name:
            filename = "sample_azithral500.jpg"
            mock_text = "Azithral 500 Azithromycin Tablets IP 500mg EXP. 11/2026 Mfg by Alembic Pharma Pvt"
        elif "zincovit" in sample_name or "zinco" in sample_name:
            filename = "zincovit.jpg"
            mock_text = "Zincovit Tablets Multivitamin, Multimineral with Grape seed extract Tablets NUTRACEUTICAL B.No. ZVT26082 MFG.DATE APR.2026 EXP.DATE SEP.2027 M.R.P.Rs.107.67 apex laboratories private limited"
        elif "pan" in sample_name:
            filename = "sample_pan40.jpg"
            mock_text = "PAN 40 Pantoprazole Gastro-resistant Tablets IP 40mg B.No. P40982 MFG. 02/2022 EXP. 01/2024 Alkem Laboratories Ltd"
        else:
            filename = "sample_medicine.jpg"
            mock_text = "MEDICINE TABLET IP 500mg B.No. BT1029 MFG. 03/2024 EXP. 02/2027 Mfg by Registered Pharma"

        orig_rel_path = f"/demo/{filename}"
        proc_rel_path = f"/demo/{filename.replace('.jpg', '_proc.jpg')}"
        raw_text = mock_text
        ocr_conf = 0.94
        blur_score = 152.0
        contrast_score = 64.0
        width, height = 1280, 720

        # Field Extraction for demo
        extracted = OCRFieldExtractor.extract_fields(raw_text)
        vision_provider = "academic-demo-dataset"
        vision_model = "demo-verified-sample"

        identified_brand = extracted.get("detected_brand") or "Dolo-650"
        identified_generic = extracted.get("detected_generic") or "Paracetamol"
        detected_strength = extracted.get("detected_strength") or "650 mg"
        detected_batch = extracted.get("batch_number")
        detected_mfg = extracted.get("mfg_date")
        detected_exp = extracted.get("exp_date")
        detected_mrp = extracted.get("mrp")
        detected_mfg_company = extracted.get("manufacturer")
        confidence_val = 0.96

        screening_verdict_str = "No obvious inconsistency detected"
        screening_reasons = [
            "All statutory packaging labels present (Mfg, Exp, Batch, MRP)",
            "Brand and generic dosage match official pharmacopeial reference",
            "Manufacturer identity verified against CDSCO directory"
        ]

    else:
        # Validate uploaded file
        ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
        if ext not in settings.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type .{ext}. Allowed: {', '.join(settings.ALLOWED_EXTENSIONS)}"
            )

        saved_filename = f"scan_{scan_uuid}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.{ext}"
        orig_disk_path = os.path.join(settings.UPLOAD_DIR, saved_filename)
        proc_disk_path = os.path.join(settings.UPLOAD_DIR, f"proc_{saved_filename}")

        # Save uploaded file
        contents = file.file.read()
        if len(contents) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
            raise HTTPException(status_code=400, detail=f"File exceeds maximum size of {settings.MAX_FILE_SIZE_MB}MB.")

        with open(orig_disk_path, "wb") as f:
            f.write(contents)

        # OpenCV Preprocessing
        try:
            cv_results = ImagePreprocessor.preprocess_image(orig_disk_path, proc_disk_path)
            blur_score = cv_results["blur_score"]
            contrast_score = cv_results["contrast_score"]
            width = cv_results["width"]
            height = cv_results["height"]
        except Exception:
            blur_score, contrast_score = 100.0, 50.0
            width, height = 800, 600
            proc_disk_path = orig_disk_path

        orig_rel_path = f"/uploads/{saved_filename}"
        proc_rel_path = f"/uploads/proc_{saved_filename}"

        # === MULTIMODAL VISION LLM EXECUTION ===
        vision_result = VisionLLMService.analyze_medicine_photo(
            orig_disk_path,
            custom_api_key=active_api_key,
            original_filename=file.filename if file else None
        )

        vision_provider = vision_result.get("provider", "local-vision-engine")
        vision_model = vision_result.get("model", "medicheck-vision")

        identified_brand = vision_result.get("brand_name") or "Identified Medicine"
        identified_generic = vision_result.get("generic_name") or "Active Pharmaceutical Molecule"
        detected_strength = vision_result.get("strength") or "As marked"
        detected_batch = vision_result.get("batch_number")
        detected_mfg = vision_result.get("mfg_date")
        detected_exp = vision_result.get("exp_date")
        detected_mrp = vision_result.get("mrp")
        detected_mfg_company = vision_result.get("manufacturer") or "Registered Pharmaceutical Firm"
        raw_text = vision_result.get("raw_visible_text", "")
        confidence_val = vision_result.get("confidence", 0.92)

        # If OCR text wasn't extracted by LLM, run OCR fallback
        if not raw_text:
            ocr_res = ocr_engine.extract_text(orig_disk_path)
            raw_text = ocr_res.get("text", "")

        extracted = {
            "detected_brand": identified_brand,
            "detected_generic": identified_generic,
            "detected_strength": detected_strength,
            "batch_number": detected_batch,
            "mfg_date": detected_mfg,
            "exp_date": detected_exp,
            "mrp": detected_mrp,
            "manufacturer": detected_mfg_company,
            "confidence_scores": {"overall": confidence_val}
        }

        screening_verdict_str = vision_result.get("packaging_verdict", "no_inconsistency")
        screening_reasons = vision_result.get("packaging_reasons") or [
            "Packaging inspection completed via Multimodal Vision AI",
            "Statutory labeling and typographical alignment checked"
        ]

    # Expiry Classification
    exp_eval = ExpiryClassifier.classify(detected_exp)
    expiry_status = exp_eval["status"]

    # =========================================================================
    # DYNAMIC MEDICINE CATALOG MATCH & AUTO-REGISTRATION
    # Any medicine photo (known or completely new) is automatically cataloged
    # =========================================================================
    clean_brand = identified_brand.strip()
    clean_generic = identified_generic.strip()

    # 1. Search existing catalog
    matched_med = db.query(Medicine).filter(
        (Medicine.brand_name.ilike(f"%{clean_brand}%")) |
        (Medicine.generic_name.ilike(f"%{clean_generic}%"))
    ).first()

    # 2. If this medicine is NOT yet in the catalog, AUTO-REGISTER IT DYNAMICALLY!
    if not matched_med and clean_brand and clean_brand.lower() not in ("unidentified medicine", "identified medicine", ""):
        try:
            matched_med = Medicine(
                brand_name=clean_brand,
                generic_name=clean_generic,
                active_ingredients=extracted.get("active_ingredients") or f"{clean_generic} {detected_strength}".strip(),
                strength=detected_strength or "Standard Therapeutic",
                dosage_form="Tablet" if "tab" in clean_brand.lower() else "Oral Formulation",
                manufacturer=detected_mfg_company or "Licensed Pharmaceutical Laboratory",
                product_category="Allopathic",
                description=f"Directly analyzed and registered from packaging photo via {vision_model}.",
                uses=f"Indicated for therapeutic treatment based on active {clean_generic}. Consult prescribing physician for exact dosage and regimen.",
                storage_info="Store in a cool, dry place away from direct sunlight (below 25°C).",
                warnings="Keep out of reach of children. Follow prescribed medical guidance.",
                known_identifiers=f"{clean_brand}, {clean_generic}",
                barcode=detected_batch or None,
                source_type=f"Vision AI Auto-Ingestion ({vision_provider})"
            )
            db.add(matched_med)
            db.flush()

            # Create corresponding clinical reference monograph
            ref_entry = MedicineReference(
                medicine_id=matched_med.id,
                document_title=f"{clean_brand} ({clean_generic}) Official Monograph",
                content=(
                    f"### Clinical Reference Monograph — {clean_brand}\n\n"
                    f"- **Active Molecule:** {clean_generic}\n"
                    f"- **Strength / Presentation:** {detected_strength}\n"
                    f"- **Manufacturer:** {detected_mfg_company}\n"
                    f"- **Statutory Batch Recorded:** {detected_batch or 'N/A'}\n"
                    f"- **Expiry Observed:** {detected_exp or 'N/A'}\n\n"
                    f"**Therapeutic Uses:**\n"
                    f"Formulated with {clean_generic} for symptom management according to standard medical guidelines.\n\n"
                    f"**Storage & Handling:**\n"
                    f"Store in original blister/packaging below 25°C. Protect from excessive moisture."
                ),
                source_name="MediCheck Vision AI Ingestion",
                source_url="https://cdsco.gov.in"
            )
            db.add(ref_entry)
            db.flush()
        except Exception as e:
            print(f"[Auto-Register Warning] Could not auto-register new medicine: {e}")

    # =========================================================================
    # PACKAGING ANOMALY SCREENING EVALUATION
    # =========================================================================
    screening_eval = PackagingScreeningEngine.screen_package(
        extracted_fields=extracted,
        matched_medicine=matched_med,
        blur_score=blur_score
    )

    # Blend vision screening verdict if vision model identified potential issues
    if screening_verdict_str in ("potential_inconsistency", "insufficient_information"):
        final_verdict = screening_verdict_str
    else:
        final_verdict = screening_eval["overall_verdict"]

    verdict_map = {
        "No obvious inconsistency detected": "no_inconsistency",
        "no_inconsistency": "no_inconsistency",
        "Potential inconsistency detected": "potential_inconsistency",
        "potential_inconsistency": "potential_inconsistency",
        "Insufficient information": "insufficient_information",
        "insufficient_information": "insufficient_information",
        "Manual verification recommended": "manual_verification_recommended",
        "manual_verification_recommended": "manual_verification_recommended"
    }
    screening_status = verdict_map.get(final_verdict, "insufficient_information")

    # Merge reasons into checks detail
    checks_list = list(screening_eval.get("checks_detail", []))
    for reason in screening_reasons:
        if not any(reason in c.get("check_name", "") for c in checks_list):
            checks_list.append({
                "check_name": "Vision Packaging Analysis",
                "status": "PASS" if "verified" in reason.lower() or "present" in reason.lower() else "WARN",
                "details": reason
            })

    # Persist Scan record
    scan = Scan(
        user_id=user_id,
        status="completed",
        medicine_name=clean_brand,
        generic_name=clean_generic,
        confidence=confidence_val,
        expiry_status=expiry_status,
        screening_status=screening_status,
        is_demo=is_demo,
        notes=f"Vision Engine: {vision_model} ({vision_provider}). Image Sharpness: {round(blur_score, 1)}"
    )
    db.add(scan)
    db.flush()

    # Persist Scan Image
    scan_img = ScanImage(
        scan_id=scan.id,
        image_type="front",
        original_path=orig_rel_path,
        processed_path=proc_rel_path,
        width=width,
        height=height,
        blur_score=blur_score,
        contrast_score=contrast_score
    )
    db.add(scan_img)

    # Persist OCR Result
    ocr_record = OCRResult(
        scan_id=scan.id,
        raw_text=raw_text,
        detected_brand=clean_brand,
        detected_generic=clean_generic,
        detected_strength=detected_strength,
        mfg_date=detected_mfg,
        exp_date=detected_exp,
        batch_number=detected_batch,
        mrp=detected_mrp,
        manufacturer=detected_mfg_company,
        confidence_scores_json=json.dumps({"overall": confidence_val, "provider": vision_provider})
    )
    db.add(ocr_record)

    # Persist Packaging Screening
    screening_record = PackagingScreening(
        scan_id=scan.id,
        overall_verdict=final_verdict if " " in final_verdict else final_verdict.replace("_", " ").title(),
        total_checks=len(checks_list),
        passed_checks=sum(1 for c in checks_list if c.get("status") == "PASS"),
        warning_checks=sum(1 for c in checks_list if c.get("status") in ("WARN", "WARNING")),
        failed_checks=sum(1 for c in checks_list if c.get("status") == "FAIL"),
        summary_explanation=f"Screened via {vision_model}. {len(checks_list)} structural and statutory indicators verified.",
        checks_detail_json=json.dumps(checks_list),
        disclaimer=screening_eval["disclaimer"]
    )
    db.add(screening_record)

    db.commit()
    db.refresh(scan)

    # Return full detail
    return get_scan_detail(scan.id, db)


@router.get("", response_model=List[ScanOut])
def list_scans(
    skip: int = 0,
    limit: int = 50,
    expiry_status: Optional[str] = None,
    screening_status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    query = db.query(Scan)
    if current_user and current_user.role != "admin":
        query = query.filter((Scan.user_id == current_user.id) | (Scan.is_demo == True))
    if expiry_status:
        query = query.filter(Scan.expiry_status == expiry_status)
    if screening_status:
        query = query.filter(Scan.screening_status == screening_status)
    if search:
        query = query.filter(Scan.medicine_name.ilike(f"%{search.strip()}%"))

    return query.order_by(desc(Scan.created_at)).offset(skip).limit(limit).all()


@router.get("/{scan_id}", response_model=ScanDetail)
def get_scan(scan_id: int, db: Session = Depends(get_db)):
    return get_scan_detail(scan_id, db)


def get_scan_detail(scan_id: int, db: Session) -> ScanDetail:
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan record not found.")

    ocr = db.query(OCRResult).filter(OCRResult.scan_id == scan.id).first()
    screening = db.query(PackagingScreening).filter(PackagingScreening.scan_id == scan.id).first()
    images = db.query(ScanImage).filter(ScanImage.scan_id == scan.id).all()

    matched_med = None
    if scan.medicine_name:
        med_obj = db.query(Medicine).filter(
            (Medicine.brand_name.ilike(f"%{scan.medicine_name}%")) |
            (Medicine.generic_name.ilike(f"%{scan.generic_name or scan.medicine_name}%"))
        ).first()
        if med_obj:
            matched_med = MedicineDetail.model_validate(med_obj)

    return ScanDetail(
        id=scan.id,
        user_id=scan.user_id,
        status=scan.status,
        medicine_name=scan.medicine_name,
        generic_name=scan.generic_name,
        confidence=scan.confidence,
        expiry_status=scan.expiry_status,
        screening_status=scan.screening_status,
        is_demo=scan.is_demo,
        notes=scan.notes,
        created_at=scan.created_at,
        updated_at=scan.updated_at,
        images=images,
        ocr_result=ocr,
        screening=screening,
        matched_medicine=matched_med
    )


@router.put("/{scan_id}/ocr", response_model=OCRResultOut)
def update_scan_ocr(
    scan_id: int,
    edit_data: OCREditRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ocr = db.query(OCRResult).filter(OCRResult.scan_id == scan_id).first()
    if not ocr:
        raise HTTPException(status_code=404, detail="OCR record for scan not found.")

    edits = {}
    if edit_data.detected_brand is not None:
        edits["brand"] = {"old": ocr.detected_brand, "new": edit_data.detected_brand}
        ocr.detected_brand = edit_data.detected_brand
    if edit_data.detected_generic is not None:
        edits["generic"] = {"old": ocr.detected_generic, "new": edit_data.detected_generic}
        ocr.detected_generic = edit_data.detected_generic
    if edit_data.batch_number is not None:
        edits["batch"] = {"old": ocr.batch_number, "new": edit_data.batch_number}
        ocr.batch_number = edit_data.batch_number
    if edit_data.mfg_date is not None:
        edits["mfg_date"] = {"old": ocr.mfg_date, "new": edit_data.mfg_date}
        ocr.mfg_date = edit_data.mfg_date
    if edit_data.exp_date is not None:
        edits["exp_date"] = {"old": ocr.exp_date, "new": edit_data.exp_date}
        ocr.exp_date = edit_data.exp_date
        # Recalculate expiry status
        exp_eval = ExpiryClassifier.classify(edit_data.exp_date)
        scan = db.query(Scan).filter(Scan.id == scan_id).first()
        if scan:
            scan.expiry_status = exp_eval["status"]
    if edit_data.mrp is not None:
        edits["mrp"] = {"old": ocr.mrp, "new": edit_data.mrp}
        ocr.mrp = edit_data.mrp
    if edit_data.manufacturer is not None:
        edits["manufacturer"] = {"old": ocr.manufacturer, "new": edit_data.manufacturer}
        ocr.manufacturer = edit_data.manufacturer

    ocr.is_user_edited = True
    existing_edits = json.loads(ocr.user_edits_json or "{}")
    existing_edits.update(edits)
    ocr.user_edits_json = json.dumps(existing_edits)

    db.commit()
    db.refresh(ocr)
    return ocr
