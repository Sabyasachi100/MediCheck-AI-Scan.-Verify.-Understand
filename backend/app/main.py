import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.core.database import SessionLocal, Base, engine
from app.core.init_db import seed_database
from app.models import Medicine
from app.api.v1.router import api_router

# Ensure schema exists on startup
Base.metadata.create_all(bind=engine)
db = SessionLocal()
try:
    if db.query(Medicine).count() == 0:
        seed_database(db)
except Exception as e:
    print(f"[Init DB] Seed note: {e}")
finally:
    db.close()

app = FastAPI(
    title=f"{settings.APP_NAME} Backend API",
    description="Full-stack AI healthcare intelligence platform for medicine packaging recognition, OCR extraction, packaging anomaly screening, and RAG medical assistant.",
    version=settings.APP_VERSION,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for uploads & demo assets
uploads_dir = settings.UPLOAD_DIR
demo_dir = settings.DEMO_DATA_DIR
os.makedirs(uploads_dir, exist_ok=True)
os.makedirs(demo_dir, exist_ok=True)

app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")
app.mount("/demo", StaticFiles(directory=demo_dir), name="demo")

# Include v1 API router
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/")
def root():
    return {
        "service": settings.APP_NAME,
        "tagline": "Scan. Verify. Understand.",
        "version": settings.APP_VERSION,
        "status": "operational",
        "docs_url": "/docs",
        "api_v1": settings.API_V1_PREFIX
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }
