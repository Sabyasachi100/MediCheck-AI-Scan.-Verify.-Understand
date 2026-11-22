from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import OCRResult, Scan
from app.schemas import OCRResultOut

router = APIRouter(prefix="/ocr", tags=["OCR"])


@router.get("/{scan_id}", response_model=OCRResultOut)
def get_scan_ocr(scan_id: int, db: Session = Depends(get_db)):
    ocr = db.query(OCRResult).filter(OCRResult.scan_id == scan_id).first()
    if not ocr:
        raise HTTPException(status_code=404, detail="OCR record for scan not found.")
    return ocr
