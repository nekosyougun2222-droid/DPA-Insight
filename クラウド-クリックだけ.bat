@echo off
chcp 65001 >nul
cd /d "%~dp0"
title DPA Insight クラウド（クリックだけ手順）
echo %~dp0> "このフォルダのパス.txt"
start "" "%~dp0click-render.html"
timeout /t 1 /nobreak >nul
start "" notepad.exe "%~dp0このフォルダのパス.txt"
exit /b 0
