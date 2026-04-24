@echo off
start "" "%~dp0start-server.bat"
timeout /t 2 >nul
start "" "http://localhost:8080"
