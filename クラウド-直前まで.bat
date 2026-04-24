@echo off
chcp 65001 >nul
cd /d "%~dp0"
title DPA Insight クラウド直前まで
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0クラウド-直前まで.ps1"
exit /b %ERRORLEVEL%
