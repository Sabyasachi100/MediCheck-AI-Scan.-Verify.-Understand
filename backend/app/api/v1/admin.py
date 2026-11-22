from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import Medicine, Scan, User, OCRResult
from app.schemas import MedicineCreate, MedicineOut
from app.api.deps import get_current_admin_user

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/dashboard")
def get_admin_dashboard(db: Session = Depends(get_db), admin=Depends(get_current_admin_user)):
    return {
        "total_users": db.query(User).count(),
        "total_medicines": db.query(Medicine).count(),
        "total_scans": db.query(Scan).count(),
        "system_status": "Healthy",
        "ocr_engine": "Tesseract (Modular)",
        "rag_provider": "Enabled"
    }


@router.post("/medicines", response_model=MedicineOut)
def admin_add_medicine(
    data: MedicineCreate,
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin_user)
):
    med = Medicine(**data.model_dump())
    db.add(med)
    db.commit()
    db.refresh(med)
    return med


@router.delete("/medicines/{medicine_id}")
def admin_delete_medicine(
    medicine_id: int,
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin_user)
):
    med = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found.")
    db.delete(med)
    db.commit()
    return {"message": "Medicine deleted successfully."}
