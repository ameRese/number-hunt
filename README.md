# Number Hunt

**Number Hunt** は、注意機能のリハビリテーションを目的とした数字探しゲームです。
画面上に散らばった数字の中から、指定されたターゲット数字を素早く見つけてタップすることで、視覚的注意能力や探索能力をトレーニングします。

## 🎮 特徴

*   **4段階の難易度設定:** 「かんたん」から「げきむず」まで、ユーザーの状態に合わせたレベル選択が可能。
*   **詳細なリザルト分析:**
    *   **正答率:** 正確な認識力を測定。
    *   **平均反応速度:** 情報処理速度を秒単位で計測。
    *   **反応速度推移グラフ:** ゲーム中の集中力の持続性を可視化。
*   **PWA (Progressive Web Apps) 対応:**
    *   オフラインでもプレイ可能。
    *   ホーム画面に追加してネイティブアプリのように利用可能。
*   **レスポンシブデザイン:** PC、タブレット、スマートフォンなど、あらゆるデバイスで快適に動作。
*   **アクセシビリティ:** ダークモードベースの目に優しいデザイン、直感的なUI。

## 🛠️ 技術スタック

このプロジェクトは以下の最新技術スタックを使用して構築されています。

*   **Frontend Framework:** [React 19](https://react.dev/)
*   **Language:** [TypeScript](https://www.typescriptlang.org/)
*   **Styling:** [Tailwind CSS 4](https://tailwindcss.com/)
*   **UI Components:** [shadcn/ui](https://ui.shadcn.com/)
*   **Build Tool:** [Vite](https://vitejs.dev/)
*   **Routing:** [Wouter](https://github.com/molefrog/wouter)
*   **Charts:** [Recharts](https://recharts.org/) (リザルト画面のグラフ描画)
*   **PWA:** [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)

## 🚀 セットアップと実行

ローカル環境で開発サーバーを起動する手順です。

```bash
# 依存関係のインストール
pnpm install

# 開発サーバーの起動
pnpm dev
```

ブラウザで `http://localhost:3000` にアクセスして確認できます。

## 📱 PWAとしての利用

1.  ブラウザでアプリを開きます。
2.  ブラウザのメニューから「ホーム画面に追加」または「アプリをインストール」を選択します。
3.  ホーム画面に追加されたアイコンから、オフライン環境でも起動できます。

## 📄 ライセンス

MIT License
