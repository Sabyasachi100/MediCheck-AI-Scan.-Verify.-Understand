from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import PackagingScreening
from app.schemas import PackagingScreeningOut

router = APIRouter(prefix="/screening", tags=["Packaging Screening"])


@router.get("/{scan_id}", response_model=PackagingScreeningOut)
def get_scan_screening(scan_id: int, db: Session = Depends(get_db)):
    screening = db.query(PackagingScreening).filter(PackagingScreening.scan_id == scan_id).first()
    if not screening:
        raise HTTPException(status_code=404, detail="Packaging screening record not found.")
    return screening
