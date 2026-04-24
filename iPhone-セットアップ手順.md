# iPhone で DPA Insight を使う完全ガイド

難しそうに見えますが、**1回だけ**やれば以降はiPhoneのホーム画面からタップで開くだけです。

全工程 **約30〜40分** です。順番にやっていきましょう。

---

## 全体像

```
【PC】 プロジェクト
    ↓ ①GitHubに置く
【GitHub】 コードの置き場所
    ↓ ②Renderに繋ぐ
【Render】 24時間動くサーバー
    ↓ ③URLをiPhoneで開く
【iPhone】 ホーム画面に追加 → 完成！
```

ステップは 4 つだけ：

- **STEP 1** GitHub アカウント作成（5分）
- **STEP 2** GitHub Desktop でプロジェクトをアップロード（10分）
- **STEP 3** Render に繋いで公開（10分）
- **STEP 4** iPhone のホーム画面に追加（1分）

---

# STEP 1. GitHub アカウントを作る（5分）

## 1-1. サイトを開く

Chrome/Edge で以下にアクセス：

<https://github.com/signup>

## 1-2. 項目を入力

| 入力欄 | 入れるもの |
| --- | --- |
| Email | ふだん使うメールアドレス |
| Password | 15文字以上 or 8文字以上で数字/記号混ぜる |
| Username | 英数字で好きなもの（例: `nekosyougun`） |
| Email preferences | チェック外してOK |

パズル認証 → `Create account` をクリック。

## 1-3. メール認証

登録したメールに届く **8桁コード** を入力。

## 1-4. 無料プランで進める

- 質問はスキップして構いません
- 最後に `Continue for free` を選ぶ

→ GitHub のホーム画面が表示されれば完了。

---

# STEP 2. GitHub Desktop でプロジェクトをアップロード（10分）

## 2-1. GitHub Desktop をインストール

<https://desktop.github.com/> から「Download for Windows」をクリック → 実行してインストール。

## 2-2. サインイン

- 起動すると `Sign in to GitHub.com` が出る → クリック
- ブラウザが開き `Authorize desktop` をクリック
- 「Open GitHub Desktop」を許可

「名前」「メール」の設定画面が出たら **Use my GitHub account name and email address** を選んで `Finish`。

## 2-3. プロジェクトを登録する

GitHub Desktop のメイン画面：

1. 左上 `File` メニュー → `Add local repository...`
2. `Choose...` で
   `C:\Users\nekos\OneDrive\デスクトップ\DPA-Insight`
   を選ぶ
3. 「create a repository」というリンクが出たら **クリック**
4. 出てきたダイアログで：
   - Name: `DPA-Insight`（そのまま）
   - Description: 空欄OK
   - Local path: そのまま
   - Git ignore: `None` のまま
   - License: `None` のまま
5. `Create repository` をクリック

## 2-4. 最初のコミット

画面左下に「1 changed file」などが出ているはず。

1. 左下の **Summary** 欄に `Initial commit` と入力
2. 下の青い **Commit to main** をクリック

## 2-5. GitHub にアップロード

画面上部に青い **Publish repository** ボタンが出ます：

1. クリック
2. `Keep this code private` の **チェックを外す**（Renderが読み込むため公開に）
    - 「見られるのが嫌だな」と思っても、コード自体は誰でも閲覧できるだけで、あなたのアカウントの操作はできません
3. `Publish Repository` をクリック

→ アップロード完了。

> うまくいかない場合：Publish repository で認証を求められたら、ブラウザで自動的にGitHubにログインする画面が開くので `Authorize` をクリック。

---

# STEP 3. Render でサーバーを公開する（10分）

## 3-1. Render にサインアップ

<https://dashboard.render.com/register> を開く。

`GitHub` ボタンをクリック → 自分のアカウントでログイン → `Authorize Render` をクリック。

メール認証が来たら確認リンクをクリック。

## 3-2. Blueprint から作る

Render ダッシュボードの右上の青い **+ New** ボタン → `Blueprint` を選ぶ。

「Connect a repository」画面：

1. もし `DPA-Insight` が出てこない場合：
   - `Configure account` をクリック
   - GitHub の画面で `Only select repositories` → `DPA-Insight` を選んで `Save`
2. `DPA-Insight` 行の右の **Connect** をクリック

## 3-3. Blueprint の内容を確認

プロジェクトに `render.yaml` を置いてあるので、自動で以下の構成が読み込まれます：

- サービス名: `dpa-insight`
- Node 20 / Starter プラン
- 永続ディスク 1GB

画面下までスクロールして `Apply` をクリック。

## 3-4. 支払い情報を入力

永続ディスク付きプランのため、支払いカード登録が必要です：

- **月額 約7ドル**（Starter）+ **ディスク1GB 月額約0.25ドル** = 合計 **月800〜1,000円ほど**
- 使わない月は Dashboard から Suspend で停止できます

Name / Card 番号を入れて `Save`。

## 3-5. デプロイ完了を待つ

- 画面がデプロイ画面に遷移し、ログが流れます
- **5〜10分** で `Live` と緑色になります（初回は時間がかかります）
- 上部に表示されているURL（例: `https://dpa-insight-xxxx.onrender.com`）があなたのアプリの公開URLです

このURLを **iPhone にメモ / 自分宛メール** で送っておいてください。

---

# STEP 4. iPhone のホーム画面に追加（1分）

## 4-1. Safari で開く

必ず **Safari**（Chrome や Firefox ではなく）でURLを開きます。

## 4-2. 共有ボタンから追加

1. 画面下の **共有ボタン**（□に↑のマーク）をタップ
2. 下にスクロール
3. **「ホーム画面に追加」** をタップ
4. 名前を確認 → **追加**

## 4-3. 完成！

ホーム画面に `DPA Insight` アイコンが追加されます。
タップするとアドレスバーなしのフルスクリーンでアプリとして起動します。

---

# 困ったときの対処

## Q1. `Publish repository` でエラーが出た

→ GitHub Desktop の `File` → `Options` → `Accounts` で「Sign out」して「Sign in」し直す。

## Q2. Render の Blueprint 画面で `render.yaml` が見つからないと言われる

→ GitHub の `DPA-Insight` リポジトリページをブラウザで開き、ファイル一覧に `render.yaml` があるか確認。なければ STEP 2 のコミット&プッシュが未完了なので、GitHub Desktop で再度確認。

## Q3. Render のデプロイが失敗する

→ Render の `Logs` タブで赤い行を確認。だいたい Node バージョンか `npm install` の問題。その内容をこちらに貼り付けてください、対応します。

## Q4. iPhone で開くと「このサイトに接続できません」

→ URLが `https://` で始まっているか確認。Renderは `https` で配信されます。

## Q5. 途中で料金が気になった / やっぱりやめたい

→ Render Dashboard → サービス → `Settings` → 最下部 `Delete Service`。課金も止まります。

---

# コード更新方法（後日）

`app.js` など何か直した後：

1. GitHub Desktop を開く
2. Summary に「修正内容」を書く
3. `Commit to main` → `Push origin`
4. Render が自動で再デプロイ（2〜5分）
5. iPhone でアプリを開き直せば最新版（SWが自動で差し替え）
