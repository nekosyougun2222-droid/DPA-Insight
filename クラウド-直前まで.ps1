# Render デプロイの「できる直前」まで: ローカル Git 準備 + ブラウザを開く + 次の手順をファイルに書く
# 使い方: 「クラウド-直前まで.bat」をダブルクリック

$ErrorActionPreference = "Continue"
$Root = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
Set-Location -LiteralPath $Root
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$nextFile = Join-Path $Root "RENDER-次にこれだけ.txt"

Write-Host ""
Write-Host "========================================"
Write-Host "  DPA Insight / クラウド(Render) 直前まで"
Write-Host "========================================"
Write-Host ""

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Host "[停止] Git が入っていません。"
  Write-Host "  ブラウザでインストーラを開きます。インストール後は PC を再起動してから、"
  Write-Host "  もう一度「クラウド-直前まで.bat」を実行してください。"
  Write-Host ""
  Start-Process "https://git-scm.com/download/win"
  Read-Host "Enter で終了"
  exit 1
}

$email = (& git config user.email 2>$null)
if ([string]::IsNullOrWhiteSpace($email)) {
  Write-Host "[要操作] Git にメールと名前を一度だけ登録してください（コピーして PowerShell に貼り付け）:"
  Write-Host '  git config --global user.email "あなたのメールアドレス"'
  Write-Host '  git config --global user.name "あなたの名前"'
  Write-Host ""
  Read-Host "終わったら Enter を押してください"
}

if (-not (Test-Path (Join-Path $Root ".git"))) {
  Write-Host "[作業] git init ..."
  & git -C $Root init
}

Write-Host "[作業] ファイルをステージしてコミットします..."
& git -C $Root add -A
& git -C $Root diff --cached --quiet
if ($LASTEXITCODE -eq 1) {
  $commitMsg = "DPA Insight: Render ready"
  & git -C $Root commit -m $commitMsg 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[注意] コミットに失敗しました。git config user.email / user.name を確認してください。"
  }
}
else {
  Write-Host "（変更なし）すでにコミット済みか、コミットするファイルがありません。"
}
& git -C $Root branch -M main 2>&1 | Out-Null

$remoteUrl = ""
try {
  $remoteUrl = (& git -C $Root remote get-url origin 2>$null)
}
catch { }

$body = @"
================================================================================
  ここから先は、あなたの「ログイン」と「数回クリック」だけです
================================================================================

■ いまブラウザで開いたはずのタブ
  - GitHub … 新しいリポジトリ作成ページ
  - Render … ダッシュボード

■ 手順（この順番）

1) GitHub の画面で
   - Repository name: 好きな名前（例: dpa-insight）
   - Public で OK
   - 「Add a README file」はチェックしない（空のまま）
   - Create repository をクリック

2) 作成直後のページに出る「…or push an existing repository from the command line」
   のコマンドをそのまま使ってもよいです。
   または、下の 2 行だけ、自分の URL に置き換えて PowerShell で実行:

   git remote remove origin
   git remote add origin https://github.com/＜ユーザー名＞/＜リポジトリ名＞.git
   git push -u origin main

   （すでに origin がある場合は「remove」がエラーになることがあります。そのときは
    git remote set-url origin https://github.com/...git の 1 行で置き換えでもOK）

3) Render の画面で
   - 右上 New → Blueprint
   - さっきの GitHub リポジトリを選ぶ
   - Apply（または Connect）で render.yaml を読み込ませる
   - デプロイ完了を待つ

4) 表示された https://xxxx.onrender.com を
   iPhone の Safari で開き → 共有 → ホーム画面に追加

================================================================================
現在のフォルダ: $Root
main ブランチへのコミット: 済み（変更があればコミット済み）
origin の URL: $(if ($remoteUrl) { $remoteUrl } else { "（まだ設定されていません。上の手順2で追加）" })
================================================================================
"@

Set-Content -LiteralPath $nextFile -Value $body -Encoding UTF8
Write-Host "[OK] 次の手順を書きました: RENDER-次にこれだけ.txt"
Write-Host ""

Start-Process "https://github.com/new"
Start-Sleep -Seconds 1
Start-Process "https://dashboard.render.com/"

Write-Host "ブラウザで GitHub（新規リポジトリ）と Render を開きました。"
Write-Host "あとは RENDER-次にこれだけ.txt のとおり、画面のクリックと git push だけです。"
Write-Host ""
try {
  Invoke-Item -LiteralPath $nextFile
}
catch {
  Start-Process explorer.exe -ArgumentList "/select,`"$nextFile`""
}

Read-Host "Enter で終了"
