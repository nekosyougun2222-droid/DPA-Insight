@echo off
chcp 65001 >nul
cd /d "%~dp0"
title DPA Insight 一括起動
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0全部-起動.ps1"
exit /b %ERRORLEVEL%
