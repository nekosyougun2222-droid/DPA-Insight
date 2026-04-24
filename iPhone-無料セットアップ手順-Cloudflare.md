# iPhone で DPA Insight を **完全無料** で使う手順（Cloudflare Tunnel版）

所要時間：**約10分**
費用：**0円**（電気代除く）
条件：**自宅のPCを起動している間だけ使える**

---

## 全体像

```
【iPhone】 Safari でHTTPS URLを開く
     ↓
【Cloudflare】 無料の中継サービス
     ↓
【あなたのPC】 cloudflared（トンネル）
     ↓
【node server.js】 localhost:8080
```

PCが DPA Insight を配信 → Cloudflare が公開URLで中継 → iPhone からアクセス、という流れです。

---

# STEP 1. cloudflared をインストール（3分）

## 1-1. PowerShell を管理者で開く

1. Windows キー → `powershell` と入力
2. 「Windows PowerShell」を**右クリック** → 「管理者として実行」
3. UAC確認 → はい

## 1-2. インストール（1コマンド）

PowerShell に以下を貼り付けて Enter：

```powershell
winget install --id Cloudflare.cloudflared
```

- ライセンス同意を求められたら `Y` を入力
- インストール完了まで1〜2分

## 1-3. PATH を反映させるため PowerShell を閉じて再度開く

**普通の PowerShell**（管理者でなくてOK）を起動して、以下で動作確認：

```powershell
cloudflared --version
```

`cloudflared version 2024.xx.x ...` のような行が出れば成功。

> **うまくいかない場合**
> PowerShell をすべて閉じて、もう一度開き直してください。
> それでもダメなら公式ダウンロード版を使います：
> <https://github.com/cloudflare/cloudflared/releases/latest>
> `cloudflared-windows-amd64.exe` をダウンロードして、`C:\Tools\cloudflared.exe` などに置いて、そこを PATH に追加します。

---

# STEP 2. サーバーを起動して一時トンネルを作る（2分）

## 2-1. DPA Insight サーバーを起動

いつも通り、DPA-Insight フォルダで：

```powershell
cd "$HOME\OneDrive\デスクトップ\DPA-Insight"
node server.js
```

「DPA Insight server is running on port 8080」と出たら起動成功。
この PowerShell ウィンドウは **閉じない** でそのままにしてください。

## 2-2. トンネルを張る（別のPowerShellで）

**もう1つ PowerShell ウィンドウを開いて**、以下を実行：

```powershell
cloudflared tunnel --url http://localhost:8080
```

数秒後、こんな感じの表示が出ます：

```
+--------------------------------------------------------------------+
|  Your quick Tunnel has been created! Visit it at:                  |
|  https://strange-mouse-1234.trycloudflare.com                      |
+--------------------------------------------------------------------+
```

**この `https://xxxx.trycloudflare.com` がiPhone用のURLです！**

コピーして iPhone に送ってください（メール・メモ・AirDropなど）。

## 2-3. 動作確認

PC のブラウザでそのURLを開いてみると、DPA Insight が表示されます（HTTPSで）。

---

# STEP 3. iPhone のホーム画面に追加（1分）

1. iPhone で **Safari**（Chrome ではなく）を開く
2. さっきの URL を貼り付けて開く
3. 画面下の **共有ボタン**（□に↑）をタップ
4. **「ホーム画面に追加」** をタップ
5. **追加**

ホーム画面に DPA Insight アイコン（ピンクと紫のグラデーション）が表示されます。

---

# 毎日の使い方

## PC起動時にやること

- いつも通り `node server.js` を起動しておく
- `cloudflared tunnel --url http://localhost:8080` も起動しておく
  - URLが **毎回変わる** のが一時トンネルの弱点です
  - 変わったURLを iPhone ホーム画面に再登録が必要

### もしURLを固定したい（一度だけ設定）

永続トンネルにすると、**同じURL** をずっと使えます。手順は [URL固定手順](#url固定手順任意) 参照。

## iPhone で使うとき

1. 自宅PCが起動していて `node server.js` + `cloudflared tunnel` が動いていることを確認
2. iPhone ホーム画面の DPA Insight をタップ
3. 通常通り使える

## PCがオフの時

- iPhone のホーム画面からは起動しますが、画面は **最後にキャッシュされた内容** が出ます
- リアルタイムの更新はできません（PCを起動すれば自動で再接続）

---

# URL固定手順（任意）

毎回URLが変わるのが面倒なら、Cloudflareアカウント（無料）を作って固定トンネルにできます。

## 準備

1. <https://dash.cloudflare.com/sign-up> で無料アカウント作成（メール認証のみ）
2. ダッシュボードにログインしておく

## コマンド

```powershell
# Cloudflareにログイン（ブラウザが開きます）
cloudflared tunnel login

# トンネルを作成（名前は何でもOK）
cloudflared tunnel create dpa-insight

# DNSルートを作成（xxxx.cfargotunnel.com でアクセス可能になる）
cloudflared tunnel route dns dpa-insight dpa-insight

# トンネルを起動
cloudflared tunnel run --url http://localhost:8080 dpa-insight
```

これで **`https://dpa-insight-xxxxxxxx.cfargotunnel.com`** のような固定URLが得られます。

※ 独自ドメインを Cloudflare に登録しておけば、`https://dpa.あなたのドメイン.com` みたいなカッコいいURLにもできます（これはドメイン代が必要なので任意）。

---

# 自動起動（PC再起動時に自動でサーバーとトンネルが立ち上がる）

毎回手動で起動するのが面倒なら、`.bat` 1つで両方立ち上がるようにできます：

同梱の **`起動-iPhone用トンネル版.bat`** をダブルクリックすると、上記と同じく 2 つのウィンドウが起動します（`node` / `cloudflared` が PATH にあることが前提。足りない場合は bat が案内します）。

自分で作る場合の例：

```bat
@echo off
cd /d "%~dp0"
start "DPA Server" cmd /k "node server.js"
timeout /t 3
start "Cloudflare Tunnel" cmd /k "cloudflared tunnel --url http://localhost:8080"
```

Windows のスタートアップに入れれば起動時自動実行も可能。

---

# 困ったとき

## Q1. `cloudflared --version` でコマンドが見つからない

→ PowerShell を閉じて、**完全に新しいPowerShell** を起動。それでもダメなら公式zipから手動ダウンロード（STEP 1の末尾参照）。

## Q2. トンネルが「Unable to reach the origin service」と出る

→ `node server.js` が起動していないです。別ウィンドウで先に起動してください。

## Q3. iPhone で開くと真っ白

→ URLが `https://` で始まっているか確認。`http://` だとPWA機能が動きません。

## Q4. ずっと無料で使い続けられますか？

→ はい。Cloudflare Quick Tunnels は正式に無料サービスです。帯域制限もありません（個人利用の範囲なら）。

## Q5. セキュリティは？

→ 通信はすべてHTTPSで暗号化されます。URLを知らない人はアクセスできません（URLを他人に教えない限り）。心配なら固定トンネル＋Cloudflare Access（無料）でパスワード保護も可能です。

---

# PCオフでも使いたくなったら

将来的に「やっぱり外出先でいつでも使いたい」と思ったら、この手順書と並行して Render Starter（月750円）または 有料 Fly.io（月500〜1,000円）へ移行できます。今作ったコードはそのまま使えます。
