# DPA Insight — TDR DPA/PP予測 PWA

東京ディズニーリゾートのDPA/Priority Pass売り切れ予測・リアルタイム待ち時間・混雑予想カレンダーを提供するWebアプリ & PWA（iPhoneのホーム画面にインストール可）。

---

## 目次

1. [ローカル起動（Windows）](#1-ローカル起動windows)
2. [iPhoneのホーム画面にインストール（PWA）](#2-iphoneのホーム画面にインストールpwa)
3. [Renderへのデプロイ（常時稼働サーバー）](#3-renderへのデプロイ常時稼働サーバー)
4. [自動収集の仕組み](#4-自動収集の仕組み)
5. [X API（任意・補助）](#5-x-api任意補助)

---

## 1) ローカル起動（Windows）

### 事前準備

Node.js 18.17以上をインストールして、初回のみ依存関係を入れます。

```powershell
cd "$HOME\OneDrive\デスクトップ\DPA-Insight"
npm install
```

`npm install` 時に `sharp` がインストールされ、`icons/icon.svg` から PWA 用 PNG アイコンが自動生成されます。

### 起動

```powershell
node server.js
```

または `起動.bat` / `start-server.bat` をダブルクリック → `http://localhost:8080` を開く。

---

## 2) iPhoneのホーム画面にインストール（PWA）

このアプリは **PWA（Progressive Web App）** 化してあり、iPhoneのSafariから「ホーム画面に追加」するとネイティブアプリ風に動作します（アドレスバー無し、ホーム画面アイコン、スプラッシュ、オフライン対応）。

### 手順

1. iPhone の **Safari**（Chrome/Edge ではなく Safari）でサイトを開く
2. 下部の **共有ボタン**（□に↑）をタップ
3. **「ホーム画面に追加」** を選ぶ
4. 名称を確認して「追加」
5. ホーム画面の **DPA Insight** アイコンをタップ → フルスクリーン起動

> iPhone で開くURLは、ローカル運用の場合 `http://<PCのIP>:8080`、Renderなど公開デプロイの場合 `https://<サブドメイン>.onrender.com` になります。**ホーム画面への追加はHTTPSが強く推奨されます**（オフラインSW登録もHTTPSが必要）。

### ノッチ・セーフエリア対応

- `viewport-fit=cover` と `env(safe-area-inset-*)` により、iPhone Pro/Pro Max のノッチやホームインジケーター領域を避けて表示されます。
- ダイナミックアドレスバー対応（`100dvh`）済み。

### オフライン動作

- 初回アクセス後、`sw.js`（Service Worker）が静的ファイル（HTML/CSS/JS/アイコン）をキャッシュします。
- 電波が弱い・機内モードでも画面表示だけは復元され、再接続後にAPIが自動で更新されます。

---

## 3) Renderへのデプロイ（常時稼働サーバー）

Render.com を使うと、クラウド上で24時間稼働に近い形で公開できます。iPhone からは `https://...onrender.com` でアクセス可能になります。

**いちばん簡単な手順**は **`クラウド-クリックだけ.bat`** をダブルクリック（ブラウザに手順が出ます）。詳細・料金は **`クラウド24時間-Render手順.md`** です。

### 3-1. リポジトリを用意

プロジェクト一式を GitHub リポジトリに push。`.gitignore` により `node_modules/` と `*.json` のローカルデータは除外されます。

```powershell
cd "$HOME\OneDrive\デスクトップ\DPA-Insight"
git init
git add .
git commit -m "Initial commit: DPA Insight PWA"
git branch -M main
git remote add origin https://github.com/<YOUR_USER>/dpa-insight.git
git push -u origin main
```

### 3-2. Render に Web Service を作成

1. https://render.com にログイン
2. **New → Blueprint** を選び、上記リポジトリを指定
3. 付属の `render.yaml` が読み込まれ、次の構成で作成されます
   - Node.js 20 / Starter プラン（有料・料金は公式サイト参照）
   - Build: `npm install`（`postinstall` でアイコン生成）
   - Start: `node server.js`
   - Health check: `/healthz`
   - 永続ディスク: `/var/data` に 1GB（`DATA_DIR` 環境変数で参照）
4. デプロイ完了後、`https://dpa-insight.onrender.com` のようなURLが発行されます

### 3-3. 環境変数

`render.yaml` に以下が記述されています。必要に応じて Render ダッシュボードから変更してください。

| キー | 値 | 意味 |
| --- | --- | --- |
| `NODE_ENV` | `production` | 本番モード |
| `AUTO_START_MODE` | `web` | サーバー起動時に自動収集 |
| `AUTO_START_INTERVAL_MINUTES` | `30` | 自動収集間隔（分） |
| `DATA_DIR` | `/var/data` | 永続ディスクのパス（データ/イベント/待ち時間JSONをここに保存） |

永続ディスクを使うことで、デプロイや再起動でも蓄積データが失われません。

### 3-4. iPhone から開く

デプロイしたURLを Safari で開き、上記「ホーム画面に追加」を行えば完了です。

### 無料プランで使う場合の注意

- Render Free プランだと永続ディスクが使えず、データが再起動で消えます。
- 代替: **Fly.io**（永続ボリューム無料枠あり）/ **Railway**（月5ドル〜）/ **自宅PC + Cloudflare Tunnel**（無料）なども利用できます。

---

## 4) 自動収集の仕組み

- `server.js`: HTTP サーバー + 自動収集スケジューラ
- `events-sync.js`: 公式サイトからイベント情報を取得
- `history-sync.js`: yosocal.com のXMLから過去混雑データを取得
- `waittime-sync.js`: TDR公式の待ち時間JSON API をポーリング（8:00〜21:00 JST、パーク営業時間外は自動休止）
- `daily-sync.js`: 毎日 20:55 にその日の最終サマリーを集計
- `app.js`: フロントエンド（予測モデル・カレンダー・TODAYカード・リアルタイム表示）

データは既定で `DATA_DIR`（未設定ならプロジェクト直下）に保存されます。

---

## 5) X API（任意・補助）

`X_BEARER_TOKEN` を `.env` に設定すると X (Twitter) 検索をソースに追加できます。クレジット枯渇時はWeb収集が自動で主力として稼働します。

```env
X_BEARER_TOKEN=...
```
