# クラウドで24時間動かす（Render）

自宅PCを付けなくても、**スマホからいつでも** DPA Insight を使えます。データの保存・自動収集も **クラウド上のサーバー** が行います。

---

## 0. まずこれ（クリックだけで進める・推奨）

1. **`クラウド-クリックだけ.bat`** をダブルクリックするだけです。
2. ブラウザに **手順ページ**（`click-render.html`）が開き、あわせて **このフォルダのパス**がメモ帳に出ます。
3. ページに書いてある順に、**リンクをクリック**したり、GitHub Desktop の **メニューとボタン**を押していけば完了です（黒い画面でコマンドを打つ必要はありません）。

---

## 0-alt. コマンドで進めたい人向け

**`クラウド-直前まで.bat`** … Git を入れていて `git` / `push` を自分で打ちたい場合。`RENDER-次にこれだけ.txt` が生成されます。

---

## 料金の目安（重要）

付属の `render.yaml` は次の前提です。

| 項目 | 内容 |
|------|------|
| **プラン** | **Starter**（有料。無料プランではありません） |
| **永続ディスク** | **1GB**（`/var/data` に JSON を保存。再起動やデプロイでもデータが残る） |

Render の **無料 Web サービス** だけにすると、**永続ディスクが付けられず**、サーバー再起動のたびに**蓄積データが消える**可能性が高いです。  
「管理・蓄積をちゃんと残したい」なら **Starter + ディスク**（この Blueprint）を選ぶ想定です。最新の単価は [Render Pricing](https://render.com/pricing) で確認してください。

---

## 事前に用意するもの

1. **GitHub アカウント**（無料）
2. **Render アカウント**（GitHub でログイン可能）
3. このフォルダ **`DPA-Insight` 一式**（まだ GitHub に上げていなければ、下の「A」を実施）

---

## A. GitHub にプロジェクトを載せる（コマンド派・未実施の人だけ）

**セクション 0 の GitHub Desktop 方式を使う場合は A は不要です。** 次は PowerShell または「Git Bash」で、**DPA-Insight フォルダの中**で実行します（パスは自分のPCに合わせてください）。

```powershell
cd "$HOME\OneDrive\デスクトップ\DPA-Insight"
git init
git add .
git commit -m "DPA Insight for Render"
git branch -M main
```

GitHub 上で **新しい空のリポジトリ** を作り、表示された URL を使います（`<YOUR_USER>` と `<REPO>` は置き換え）。

```powershell
git remote add origin https://github.com/<YOUR_USER>/<REPO>.git
git push -u origin main
```

> `.gitignore` のため、個人の `.env` や手元の `data.json` などは **push されません**。クラウド上では空のデータから始まり、そこから蓄積されます。

---

## B. Render で Blueprint を作成する

1. ブラウザで [https://dashboard.render.com](https://dashboard.render.com) を開き、ログインします。
2. 右上 **New** → **Blueprint** を選びます。
3. **GitHub のリポジトリ**（さっき push したもの）を接続・選択します。
4. Render がルートの **`render.yaml`** を読み取り、サービス名・リージョン・ディスクなどを表示します。内容を確認して **Apply**（または同等の確定ボタン）を押します。
5. 初回 **ビルドとデプロイ** が終わるまで数分待ちます。ログにエラーがないか確認します。

---

## C. デプロイ後にやること

1. Render ダッシュボードで **Web サービス**を開き、画面上部の **URL**（例: `https://dpa-insight-xxxx.onrender.com`）をコピーします。
2. **PC でも iPhone でも** その URL をブラウザで開き、画面が表示されるか確認します。
3. **iPhone の Safari** で同じ URL を開き、**共有 → ホーム画面に追加** で PWA 化すると、その後はアイコンから起動できます。

---

## D. 任意：X（Twitter）API を使う

手元の `.env` はクラウドに上がりません。使う場合は Render ダッシュボードの **Environment** に次を追加します。

| Key | Value |
|-----|--------|
| `X_BEARER_TOKEN` | あなたの Bearer トークン |

保存後、自動で再デプロイされるか、手動で **Manual Deploy** します。

---

## よくある質問

### Q. 自宅の `起動.bat` やトンネルは？

クラウド運用に切り替えたら **不要**です。スマホは **Render の `https://...` だけ**見れば大丈夫です。

### Q. データはどこに？

サーバー内の **`/var/data`**（永続ディスク）。`DATA_DIR` 環境変数で指定済みです。

### Q. スリープで止まらない？

Render の **有料インスタンス**は常時起動に近い運用です（サービス種別・Render側の仕様変更は公式ドキュメントを参照）。無料枠の「スピンダウン」はこの Blueprint では使っていません。

---

## 困ったとき

- **ビルド失敗** → Render の **Logs** タブの赤い行をコピーして相談してください。  
- **画面は出るが API エラー** → 同じく Logs と、ブラウザの開発者ツールの Network を確認してください。
