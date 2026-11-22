@echo off
title MediCheck AI Launcher
echo ==========================================================
echo   MediCheck AI -- Intelligent Medicine Verification Platform
echo   Scan. Verify. Understand.
echo ==========================================================
echo Freeing ports 3000 and 8000 if previously occupied...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING 2^>nul') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING 2^>nul') do taskkill /f /pid %%a >nul 2>&1
timeout /t 1 /nobreak > nul

echo Starting Backend in a new window...
start run_backend.bat
timeout /t 3 /nobreak > nul

echo Starting Frontend in a new window...
start run_frontend.bat
echo.
echo MediCheck AI is starting!
echo Frontend: http://localhost:3000
echo Swagger Docs: http://localhost:8000/docs
echo.
pause
