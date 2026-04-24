@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ========================================
echo   DPA Insight / 準備（自動でできる範囲）
echo ========================================
echo.
echo ※ インストール画面の「次へ」や iPhone の操作は、
echo   セキュリティの関係でこちらから代行できません。
echo   このバッチが「できるところ」まで進めます。
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [要操作] Node.js が未インストールです。
  echo   ブラウザでインストーラを開きます。表示に従って「次へ」で完了させてください。
  echo   終わったら、このパソコンを一度再起動するか、ログオフしてから
  echo   もう一度「準備-自動.bat」を実行してください。
  echo.
  start "" "https://nodejs.org/ja/download/"
  pause
  exit /b 1
)
echo [OK] Node.js
for /f "delims=" %%i in ('node -v 2^>nul') do echo        %%i

echo.
echo [作業] PWA用アイコンを生成しています...
node build-icons.js
if errorlevel 1 (
  echo   （警告）build-icons でエラー。後で npm install でも再生成できます。
) else (
  echo [OK] icons フォルダの PNG
)

echo.
where cloudflared >nul 2>&1
if errorlevel 1 (
  echo [要操作] cloudflared を入れます。同意を求められたら Y で進めてください。
  where winget >nul 2>&1
  if errorlevel 1 (
    echo.
    echo   winget がありません。公式ページを開きます。
    echo   「cloudflared-windows-amd64.exe」をダウンロードし、
    echo   分かる場所に置いて PATH を通すか、手順書の STEP1 を参照してください。
    start "" "https://github.com/cloudflare/cloudflared/releases/latest"
    pause
    exit /b 1
  )
  winget install --id Cloudflare.cloudflared --accept-package-agreements --accept-source-agreements
  echo.
  echo [重要] cloudflared を入れた直後は、黒い画面（PowerShell・コマンド）を
  echo   すべて閉じてから、もう一度「準備-自動.bat」を実行してください。
  pause
  exit /b 0
)
echo [OK] cloudflared
for /f "delims=" %%i in ('cloudflared --version 2^>nul') do echo        %%i

echo.
echo ========================================
echo   準備はここまで完了です。
echo   次は「全部-起動.bat」をダブルクリック（1窓でサーバー＋トンネル）。
echo   2窓の従来版なら「起動-iPhone用トンネル版.bat」。
echo ========================================
echo.
pause
