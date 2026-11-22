Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  MediCheck AI — Intelligent Medicine Verification Platform" -ForegroundColor Green
Write-Host "  Tagline: Scan. Verify. Understand." -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green

Write-Host "`n[1/2] Launching Backend on http://localhost:8000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "$PSScriptRoot\run_backend.ps1"

Start-Sleep -Seconds 2

Write-Host "[2/2] Launching Frontend on http://localhost:3000..." -ForegroundColor Teal
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "$PSScriptRoot\run_frontend.ps1"

Write-Host "`nBoth services launched in separate windows!" -ForegroundColor Green
Write-Host "Access dashboard: http://localhost:3000" -ForegroundColor White
Write-Host "API documentation: http://localhost:8000/docs" -ForegroundColor White
