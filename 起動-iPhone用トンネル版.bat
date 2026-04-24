@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo.
  echo [エラー] node が見つかりません。
  echo   https://nodejs.org/ から LTS をインストールしてください。
  echo   詳しくは「スマホまでの手順.md」を開いてください。
  echo.
  pause
  exit /b 1
)

where cloudflared >nul 2>&1
if errorlevel 1 (
  echo.
  echo [エラー] cloudflared が見つかりません。
  echo   管理者の PowerShell で次を実行:
  echo     winget install --id Cloudflare.cloudflared
  echo   終わったら PowerShell を全部閉じて開き直し、もう一度この bat を実行。
  echo   詳しくは「スマホまでの手順.md」「iPhone-無料セットアップ手順-Cloudflare.md」
  echo.
  pause
  exit /b 1
)

echo ========================================
echo   DPA Insight  iPhone用トンネル起動
echo ========================================
echo.
echo [1/2] DPA Insight サーバーを起動します...
start "DPA Insight Server" cmd /k "cd /d %~dp0 && node server.js"

echo.
echo [2/2] Cloudflare Tunnel を起動します（数秒お待ちください）...
timeout /t 4 /nobreak >nul
start "Cloudflare Tunnel" cmd /k "cloudflared tunnel --url http://localhost:8080"

echo.
echo ========================================
echo  2つのウィンドウが開きました。
echo
echo  「Cloudflare Tunnel」側のウィンドウに
echo  表示される https://xxx.trycloudflare.com
echo  が iPhone 用のURLです。
echo
echo  iPhone で Safari で開いて、
echo  共有 ⇒ ホーム画面に追加 で完成！
echo ========================================
echo.
pause
