# Portfolio Local Server Launcher
Write-Host "Starting Portfolio Local Server..." -ForegroundColor Cyan
Write-Host ""
Write-Host "Your portfolio will open at: http://localhost:8000" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C to stop the server when you're done." -ForegroundColor Yellow
Write-Host ""

# Try to open browser
Start-Process "http://localhost:8000"

# Start Python server
try {
    python -m http.server 8000
} catch {
    Write-Host "Error: Python not found or server failed to start." -ForegroundColor Red
    Write-Host "Please install Python from https://www.python.org/downloads/" -ForegroundColor Yellow
    pause
}
