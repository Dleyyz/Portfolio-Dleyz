@echo off
echo Starting Portfolio Local Server...
echo.
echo Your portfolio will open at: http://localhost:8000
echo.
echo Press Ctrl+C to stop the server when you're done.
echo.
start http://localhost:8000
python -m http.server 8000
