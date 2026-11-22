from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.core.database import get_db
from app.models import Medicine
from app.schemas import MedicineOut, MedicineDetail, MedicineCreate
from app.api.deps import get_current_admin_user

router = APIRouter(prefix="/medicines", tags=["Medicines"])


@router.get("", response_model=List[MedicineOut])
def list_medicines(
    search: Optional[str] = None,
    category: Optional[str] = None,
    manufacturer: Optional[str] = None,
    dosage_form: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(Medicine)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Medicine.brand_name.ilike(s),
                Medicine.generic_name.ilike(s),
                Medicine.active_ingredients.ilike(s),
                Medicine.manufacturer.ilike(s)
            )
        )
    if category:
        query = query.filter(Medicine.product_category == category)
    if manufacturer:
        query = query.filter(Medicine.manufacturer.ilike(f"%{manufacturer}%"))
    if dosage_form:
        query = query.filter(Medicine.dosage_form.ilike(f"%{dosage_form}%"))

    return query.offset(skip).limit(limit).all()


@router.get("/search", response_model=List[MedicineOut])
def search_medicines(q: str = Query(..., min_length=2), db: Session = Depends(get_db)):
    s = f"%{q.strip()}%"
    return db.query(Medicine).filter(
        or_(
            Medicine.brand_name.ilike(s),
            Medicine.generic_name.ilike(s),
            Medicine.active_ingredients.ilike(s)
        )
    ).limit(10).all()


@router.get("/{medicine_id}", response_model=MedicineDetail)
def get_medicine(medicine_id: int, db: Session = Depends(get_db)):
    medicine = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine reference record not found.")
    return medicine


@router.post("", response_model=MedicineOut)
def create_medicine(
    medicine_in: MedicineCreate,
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin_user)
):
    med = Medicine(**medicine_in.model_dump())
    db.add(med)
    db.commit()
    db.refresh(med)
    return med
