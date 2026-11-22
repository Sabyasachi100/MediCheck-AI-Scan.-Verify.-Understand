from fastapi import APIRouter
from app.api.v1 import auth, medicines, scans, ocr, screening, assistant, reports, admin

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(medicines.router)
api_router.include_router(scans.router)
api_router.include_router(ocr.router)
api_router.include_router(screening.router)
api_router.include_router(assistant.router)
api_router.include_router(reports.router)
api_router.include_router(admin.router)
