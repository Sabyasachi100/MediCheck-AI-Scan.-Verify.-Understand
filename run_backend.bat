@echo off
title MediCheck AI - Backend Server
echo ==================================================
echo   Starting MediCheck AI Backend (Port 8000)
echo ==================================================
echo Checking and freeing port 8000 if occupied...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING 2^>nul') do taskkill /f /pid %%a >nul 2>&1
set PYTHONPATH=backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause
