# DPA Insight: サーバー + Cloudflare トンネルをまとめて起動し、iPhone用URLを保存・クリップボードへ
# 終了するときはこのウィンドウで Ctrl+C（サーバーも止まります）

$ErrorActionPreference = "Continue"
$Root = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
Set-Location -LiteralPath $Root
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Test-Command($Name) {
  return [bool](Get-Command $Name -ErrorAction SilentlyContinue)
}

Write-Host "========================================"
Write-Host "  DPA Insight / 一括起動"
Write-Host "========================================"
Write-Host ""

if (-not (Test-Command "node")) {
  Write-Host "[停止] node が見つかりません。「準備-自動.bat」を一度実行してください。"
  Read-Host "Enter で終了"
  exit 1
}

if (-not (Test-Command "cloudflared")) {
  Write-Host "[停止] cloudflared が見つかりません。「準備-自動.bat」を一度実行してください。"
  Read-Host "Enter で終了"
  exit 1
}

Write-Host "[1/4] アイコン生成（スキップ可）..."
& node build-icons.js 2>$null
Write-Host ""

Write-Host "[2/4] サーバーを裏で起動しています..."
$server = Start-Process -FilePath "node" -ArgumentList @("server.js") -WorkingDirectory $Root `
  -WindowStyle Minimized -PassThru
if (-not $server) {
  Write-Host "[停止] サーバーを起動できませんでした。"
  Read-Host "Enter で終了"
  exit 1
}

Write-Host "[3/4] 起動待ち（最大 60 秒）..."
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:8080/" -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -eq 200) {
      $ready = $true
      break
    }
  }
  catch { }
  Start-Sleep -Seconds 1
}

if (-not $ready) {
  Write-Host "[停止] localhost:8080 に接続できません。ファイアウォールや別アプリの占有を確認してください。"
  if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
  Read-Host "Enter で終了"
  exit 1
}

Write-Host "[OK] サーバー起動"
Write-Host ""
Write-Host "[4/4] Cloudflare トンネル（このまま開いておいてください。止めるときは Ctrl+C）"
Write-Host "      URL が出たら クリップボードにコピーし、iPhone用URL-最新.txt にも保存します。"
Write-Host ""

$urlFile = Join-Path $Root "iPhone用URL-最新.txt"
$urlWritten = $false

try {
  & cloudflared tunnel --url "http://127.0.0.1:8080" 2>&1 | ForEach-Object {
    $line = "$_"
    Write-Host $line
    if ($line -match "https://[a-zA-Z0-9-]+\.trycloudflare\.com") {
      $u = $Matches[0]
      try {
        Set-Content -LiteralPath $urlFile -Value $u -Encoding utf8
      }
      catch { }
      try {
        Set-Clipboard -Value $u
      }
      catch { }
      if (-not $urlWritten) {
        $urlWritten = $true
        Write-Host ""
        Write-Host "-------- iPhone で開くアドレス（コピー済み・同じ内容を iPhone用URL-最新.txt に保存）--------"
        Write-Host $u
        Write-Host "--------------------------------------------------------------------------------------"
        Write-Host ""
        Write-Host "【あなたがやること】iPhone の Safari で上の URL を開き、共有 → ホーム画面に追加 だけです。"
        Write-Host ""
      }
    }
  }
}
finally {
  Write-Host ""
  Write-Host "トンネルを終了しています..."
  if ($server -and -not $server.HasExited) {
    Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
  }
  Write-Host "サーバーを停止しました。"
  Read-Host "Enter で終了"
}
