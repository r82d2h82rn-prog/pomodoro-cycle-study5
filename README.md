# ポモドーロサイクル

ポモドーロ法とストップウォッチで勉強時間を管理する無料Webアプリです。

## 機能
- ⏱ ストップウォッチ（科目別記録）
- 🍅 ポモドーロタイマー（25分勉強・5分休憩）
- 📊 週間勉強グラフ（科目別カラー）
- 📅 カレンダー形式の学習記録
- 🏆 レベルアップ・称号・背景システム
- 💾 データはブラウザに自動保存

---

## Vercelへのデプロイ手順

### 1. GitHubにアップロード
1. [github.com](https://github.com) でアカウント作成（無料）
2. 「New repository」→ 名前を `pomodoro-cycle` にして作成
3. このフォルダのファイルを全てアップロード

### 2. Vercelでデプロイ
1. [vercel.com](https://vercel.com) でGitHubアカウントでログイン
2. 「Add New Project」→ `pomodoro-cycle` を選択
3. そのまま「Deploy」ボタンを押す
4. 数分で `https://pomodoro-cycle.vercel.app` が公開される

### 3. Google Search Consoleに登録（SEO必須）
1. [search.google.com/search-console](https://search.google.com/search-console) にアクセス
2. デプロイしたURLを登録
3. `sitemap.xml` を送信 → `https://あなたのURL/sitemap.xml`

---

## ローカルで動かす場合

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開く。

## ビルド

```bash
npm run build
```

`dist/` フォルダが生成される。
