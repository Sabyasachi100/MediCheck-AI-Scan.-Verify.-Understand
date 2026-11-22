@echo off
title MediCheck AI - Next.js Frontend
echo ==================================================
echo   Starting MediCheck AI Frontend (Port 3000)
echo ==================================================
echo Checking and freeing port 3000 if occupied...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING 2^>nul') do taskkill /f /pid %%a >nul 2>&1
cd frontend
echo Pre-compiling styles...
call node build-css.js
echo Starting Next.js with Webpack on port 3000...
npx next dev --webpack -p 3000
pause
