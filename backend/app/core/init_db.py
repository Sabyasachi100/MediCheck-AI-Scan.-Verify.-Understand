import os
import json
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.database import engine, Base, SessionLocal
from app.core.security import hash_password
from app.models import (
    User, Medicine, MedicineReference, Scan, ScanImage,
    OCRResult, PackagingScreening, ChatSession, ChatMessage
)


def seed_database(db: Session):
    print("Creating database schema...")
    Base.metadata.create_all(bind=engine)

    # 1. Seed Users if not present
    admin_user = db.query(User).filter(User.email == "admin@medicheck.ai").first()
    if not admin_user:
        admin_user = User(
            email="admin@medicheck.ai",
            hashed_password=hash_password("Admin@123"),
            full_name="Dr. Administrator",
            role="admin",
            is_active=True
        )
        db.add(admin_user)
        print("Created Admin user: admin@medicheck.ai (Pass: Admin@123)")

    demo_user = db.query(User).filter(User.email == "demo@medicheck.ai").first()
    if not demo_user:
        demo_user = User(
            email="demo@medicheck.ai",
            hashed_password=hash_password("Demo@123"),
            full_name="Alex Researcher",
            role="user",
            is_active=True
        )
        db.add(demo_user)
        print("Created Demo user: demo@medicheck.ai (Pass: Demo@123)")

    db.commit()
    db.refresh(admin_user)
    db.refresh(demo_user)

    # 2. Seed Medicines Catalog
    med_count = db.query(Medicine).count()
    if med_count == 0:
        json_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "../../../data/reference/medicines.json")
        )
        if os.path.exists(json_path):
            with open(json_path, "r", encoding="utf-8") as f:
                med_list = json.load(f)

            for med_data in med_list:
                refs = med_data.pop("references", [])
                med = Medicine(**med_data)
                db.add(med)
                db.flush()

                for ref_data in refs:
                    ref = MedicineReference(
                        medicine_id=med.id,
                        document_title=ref_data.get("document_title", "Regulatory Monograph"),
                        content=ref_data.get("content", ""),
                        source_name=ref_data.get("source_name", "Official Standards"),
                        source_url=med.source_url
                    )
                    db.add(ref)

            db.commit()
            print(f"Seeded {len(med_list)} official medicines into reference database.")

    # 3. Seed Demo Scans
    scan_count = db.query(Scan).count()
    if scan_count == 0:
        print("Seeding realistic demo scan records...")
        now = datetime.now(timezone.utc)

        # Scan 1: Dolo 650 (Valid, No inconsistency)
        scan1 = Scan(
            user_id=demo_user.id,
            status="completed",
            medicine_name="Dolo 650",
            generic_name="Paracetamol Tablets IP 650mg",
            confidence=0.96,
            expiry_status="valid",
            screening_status="no_inconsistency",
            is_demo=True,
            notes="Regular retail pharmacy blister package scan.",
            created_at=now - timedelta(days=2, hours=4)
        )
        db.add(scan1)
        db.flush()

        img1 = ScanImage(
            scan_id=scan1.id,
            image_type="front",
            original_path="/demo/dolo650_front.jpg",
            processed_path="/demo/dolo650_front_proc.jpg",
            width=1280,
            height=720,
            blur_score=185.4,
            contrast_score=68.2
        )
        db.add(img1)

        ocr1 = OCRResult(
            scan_id=scan1.id,
            raw_text="DOLO 650 Paracetamol Tablets IP 650 mg B.No. DL9821 MFG. 04/2025 EXP. 03/2028 M.R.P. Rs. 34.15 Incl. of all taxes Mfg by Micro Labs Ltd",
            detected_brand="Dolo 650",
            detected_generic="Paracetamol Tablets IP",
            detected_strength="650 mg",
            mfg_date="04/2025",
            exp_date="03/2028",
            batch_number="DL9821",
            mrp="34.15",
            manufacturer="Micro Labs Ltd",
            barcode_text="8901236012457",
            confidence_scores_json=json.dumps({
                "brand": 0.98,
                "batch": 0.95,
                "dates": 0.97,
                "overall": 0.96
            })
        )
        db.add(ocr1)

        screen1 = PackagingScreening(
            scan_id=scan1.id,
            overall_verdict="No obvious inconsistency detected",
            total_checks=8,
            passed_checks=8,
            warning_checks=0,
            failed_checks=0,
            summary_explanation="All mandatory packaging elements (Batch number, Mfg Date, Expiry Date, Manufacturer name, and Strength) were identified and correspond with official reference standards.",
            checks_detail_json=json.dumps([
                {"check": "Batch Number Present", "status": "passed", "detail": "Batch DL9821 detected"},
                {"check": "Expiry Date Present", "status": "passed", "detail": "Expiry 03/2028 detected (Valid, not expired)"},
                {"check": "Manufacturing Date Present", "status": "passed", "detail": "Mfg 04/2025 detected"},
                {"check": "Medicine Name Consistency", "status": "passed", "detail": "Dolo 650 matches reference formulation"},
                {"check": "Strength Verification", "status": "passed", "detail": "650 mg matches approved pharmacopeial strength"},
                {"check": "Manufacturer Verification", "status": "passed", "detail": "Micro Labs Ltd verified in manufacturer registry"},
                {"check": "Barcode / Identifier Match", "status": "passed", "detail": "Barcode 8901236012457 matches catalog record"},
                {"check": "Image Clarity & OCR Integrity", "status": "passed", "detail": "Sharpness score 185.4 satisfies minimum threshold (80.0)"}
            ]),
            disclaimer="Screening is for packaging consistency check only. It does not certify chemical composition or genuine authentication."
        )
        db.add(screen1)

        # Scan 2: Augmentin 625 Duo (Expiring soon)
        scan2 = Scan(
            user_id=demo_user.id,
            status="completed",
            medicine_name="Augmentin 625 Duo",
            generic_name="Amoxicillin and Potassium Clavulanate",
            confidence=0.92,
            expiry_status="expiring_soon",
            screening_status="no_inconsistency",
            is_demo=True,
            notes="Clinic inventory sample.",
            created_at=now - timedelta(days=5, hours=1)
        )
        db.add(scan2)
        db.flush()

        img2 = ScanImage(
            scan_id=scan2.id,
            image_type="front",
            original_path="/demo/augmentin625.jpg",
            processed_path="/demo/augmentin625_proc.jpg",
            width=1024,
            height=768,
            blur_score=162.0,
            contrast_score=60.1
        )
        db.add(img2)

        # Date 25 days from now
        exp2_date = (now + timedelta(days=25)).strftime("%m/%Y")
        ocr2 = OCRResult(
            scan_id=scan2.id,
            raw_text=f"AUGMENTIN 625 Duo Amoxicillin and Potassium Clavulanate B.No. AG7741 MFG. 01/2024 EXP. {exp2_date} GlaxoSmithKline Pharmaceuticals Ltd",
            detected_brand="Augmentin 625 Duo",
            detected_generic="Amoxicillin and Potassium Clavulanate",
            detected_strength="625 mg",
            mfg_date="01/2024",
            exp_date=exp2_date,
            batch_number="AG7741",
            manufacturer="GlaxoSmithKline Pharmaceuticals Ltd (GSK)",
            barcode_text="8901067005118",
            confidence_scores_json=json.dumps({"brand": 0.94, "batch": 0.91, "dates": 0.90, "overall": 0.92})
        )
        db.add(ocr2)

        screen2 = PackagingScreening(
            scan_id=scan2.id,
            overall_verdict="No obvious inconsistency detected",
            total_checks=8,
            passed_checks=7,
            warning_checks=1,
            failed_checks=0,
            summary_explanation="Packaging details match official GSK specifications. Notice: Medicine is expiring within 30 days.",
            checks_detail_json=json.dumps([
                {"check": "Batch Number Present", "status": "passed", "detail": "Batch AG7741 detected"},
                {"check": "Expiry Date Status", "status": "warning", "detail": f"Medicine expires in less than 30 days ({exp2_date})"},
                {"check": "Manufacturing Date Present", "status": "passed", "detail": "Mfg 01/2024 detected"},
                {"check": "Medicine Name Consistency", "status": "passed", "detail": "Augmentin 625 Duo verified"},
                {"check": "Strength Verification", "status": "passed", "detail": "625 mg (500mg+125mg) formulation valid"},
                {"check": "Manufacturer Verification", "status": "passed", "detail": "GlaxoSmithKline verified"},
                {"check": "Packaging Standard", "status": "passed", "detail": "Alu-Alu foil integrity confirmed in image"},
                {"check": "Image Clarity", "status": "passed", "detail": "Sharpness score 162.0 adequate"}
            ])
        )
        db.add(screen2)

        # Scan 3: Suspected Inconsistency (Missing Batch Number, Manufacturer Discrepancy)
        scan3 = Scan(
            user_id=demo_user.id,
            status="completed",
            medicine_name="Azithral 500",
            generic_name="Azithromycin Tablets IP 500mg",
            confidence=0.74,
            expiry_status="unknown",
            screening_status="potential_inconsistency",
            is_demo=True,
            notes="Purchased from informal vendor; packaging shows blurry font and missing batch imprint.",
            created_at=now - timedelta(days=8, hours=12)
        )
        db.add(scan3)
        db.flush()

        img3 = ScanImage(
            scan_id=scan3.id,
            image_type="front",
            original_path="/demo/azithral_anomaly.jpg",
            processed_path="/demo/azithral_anomaly_proc.jpg",
            width=900,
            height=600,
            blur_score=72.5,
            contrast_score=42.1
        )
        db.add(img3)

        ocr3 = OCRResult(
            scan_id=scan3.id,
            raw_text="Azithral 500 Azithromycin Tablets IP 500mg EXP. 11/2026 Mfg by Alembic Pharma Pvt",
            detected_brand="Azithral 500",
            detected_generic="Azithromycin Tablets IP",
            detected_strength="500 mg",
            mfg_date=None,
            exp_date="11/2026",
            batch_number=None,
            manufacturer="Alembic Pharma Pvt",
            confidence_scores_json=json.dumps({"brand": 0.82, "batch": 0.0, "dates": 0.65, "overall": 0.74})
        )
        db.add(ocr3)

        screen3 = PackagingScreening(
            scan_id=scan3.id,
            overall_verdict="Potential inconsistency detected",
            total_checks=8,
            passed_checks=4,
            warning_checks=2,
            failed_checks=2,
            summary_explanation="Statutory batch/lot identifier is completely missing from packaging, and manufacturer entity name deviates from official registered corporate name (Alembic Pharmaceuticals Ltd). Manual inspection recommended.",
            checks_detail_json=json.dumps([
                {"check": "Batch Number Present", "status": "failed", "detail": "No batch or lot number found in package text"},
                {"check": "Expiry Date Present", "status": "passed", "detail": "Expiry 11/2026 detected"},
                {"check": "Manufacturing Date Present", "status": "warning", "detail": "MFG date could not be identified"},
                {"check": "Medicine Name Consistency", "status": "passed", "detail": "Matches generic Azithromycin"},
                {"check": "Strength Verification", "status": "passed", "detail": "500 mg matches standard dosage"},
                {"check": "Manufacturer Verification", "status": "failed", "detail": "Labeled as 'Alembic Pharma Pvt' instead of official 'Alembic Pharmaceuticals Ltd'"},
                {"check": "Schedule H1 Warning Strip", "status": "warning", "detail": "Red warning strip not clearly discernible on foil"},
                {"check": "Image Sharpness", "status": "warning", "detail": "Laplacian variance 72.5 is below ideal 80.0 threshold"}
            ]),
            disclaimer="Screening is for packaging consistency check only. It does not certify chemical composition or genuine authentication."
        )
        db.add(screen3)

        # Scan 4: Expired Sample (Pan 40)
        scan4 = Scan(
            user_id=demo_user.id,
            status="completed",
            medicine_name="Pan 40",
            generic_name="Pantoprazole Gastro-resistant Tablets",
            confidence=0.95,
            expiry_status="expired",
            screening_status="no_inconsistency",
            is_demo=True,
            notes="Expired household first aid kit medicine.",
            created_at=now - timedelta(days=12)
        )
        db.add(scan4)
        db.flush()

        img4 = ScanImage(
            scan_id=scan4.id,
            image_type="front",
            original_path="/demo/pan40.jpg",
            processed_path="/demo/pan40_proc.jpg",
            width=1200,
            height=800,
            blur_score=190.2,
            contrast_score=71.0
        )
        db.add(img4)

        ocr4 = OCRResult(
            scan_id=scan4.id,
            raw_text="PAN 40 Pantoprazole Gastro-resistant Tablets IP 40mg B.No. P40982 MFG. 02/2022 EXP. 01/2024 Alkem Laboratories Ltd",
            detected_brand="Pan 40",
            detected_generic="Pantoprazole Gastro-resistant Tablets",
            detected_strength="40 mg",
            mfg_date="02/2022",
            exp_date="01/2024",
            batch_number="P40982",
            manufacturer="Alkem Laboratories Ltd",
            barcode_text="8901505001221",
            confidence_scores_json=json.dumps({"brand": 0.98, "batch": 0.94, "dates": 0.96, "overall": 0.95})
        )
        db.add(ocr4)

        screen4 = PackagingScreening(
            scan_id=scan4.id,
            overall_verdict="No obvious inconsistency detected",
            total_checks=8,
            passed_checks=7,
            warning_checks=1,
            failed_checks=0,
            summary_explanation="Packaging typography and formatting match Alkem standards. However, medicine passed its expiration date in 01/2024. Do NOT consume.",
            checks_detail_json=json.dumps([
                {"check": "Batch Number Present", "status": "passed", "detail": "Batch P40982 detected"},
                {"check": "Expiry Date Status", "status": "failed", "detail": "EXPIRED: Date 01/2024 is in the past. Do not use."},
                {"check": "Manufacturing Date Present", "status": "passed", "detail": "Mfg 02/2022 detected"},
                {"check": "Medicine Name Consistency", "status": "passed", "detail": "Pan 40 confirmed"},
                {"check": "Strength Verification", "status": "passed", "detail": "40 mg confirmed"},
                {"check": "Manufacturer Verification", "status": "passed", "detail": "Alkem Laboratories Ltd confirmed"},
                {"check": "Packaging Quality", "status": "passed", "detail": "Authentic blister layout"},
                {"check": "Image Sharpness", "status": "passed", "detail": "Sharpness score 190.2 adequate"}
            ])
        )
        db.add(screen4)

        # 4. Seed Chat Consultation for Dolo 650
        chat1 = ChatSession(
            user_id=demo_user.id,
            scan_id=scan1.id,
            title="Dolo 650 Consultation",
            created_at=now - timedelta(days=2, hours=3)
        )
        db.add(chat1)
        db.flush()

        msg1 = ChatMessage(
            session_id=chat1.id,
            role="user",
            content="Can I take Dolo 650 for a fever and headache? What are the main precautions?",
            created_at=now - timedelta(days=2, hours=3)
        )
        db.add(msg1)

        msg2 = ChatMessage(
            session_id=chat1.id,
            role="assistant",
            content="""Based on the verified official reference standards for **Dolo 650 (Paracetamol Tablets IP 650mg)**:

### 1. General Indications
Paracetamol is clinically documented for the symptomatic relief of mild-to-moderate pain (such as headaches, muscle aches, and dental discomfort) and pyrexia (fever).

### 2. Critical Safety & Dosage Rules
- **Maximum Daily Limit:** For adults, total paracetamol intake must **never exceed 4,000 mg within a 24-hour period**. Exceeding this poses severe risk of acute hepatotoxicity (liver damage).
- **Check Other Medications:** Many cough syrups, cold medications, and combination painkillers also contain paracetamol. Avoid concurrent use.
- **Alcohol Warning:** Do not consume alcohol while taking paracetamol, as it significantly amplifies the risk of toxic liver metabolites.

> **Medical Safety Disclaimer:** MediCheck AI is an informational decision-support assistant. This summary does not constitute medical advice or a prescription. If your fever persists beyond 3 days or you experience shortness of breath, please consult a qualified physician immediately.""",
            sources_json=json.dumps([
                {"title": "Paracetamol IP Monograph", "source": "Indian Pharmacopoeia"},
                {"title": "Clinical Pharmacology & Safety Profile", "source": "National Formulary of India"}
            ]),
            created_at=now - timedelta(days=2, hours=2, minutes=58)
        )
        db.add(msg2)

        db.commit()
        print("Successfully seeded demo scans and consultation conversations.")


if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
