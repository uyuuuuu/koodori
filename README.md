<h1 align="center">
  <img src="docs/brand/koodori-readme.svg" alt="Koodori" width="560">
</h1>

Koodori は Tailwind CSS v4 用の UI アニメーションライブラリです。Next.js の開発サーバーでは Studio を使って、実際の DOM 要素上でプリセットをプレビューできます。プリセットを適用すると、対応する JSX の `className` に `anim-*` クラスが追加されます。

```diff
- <button aria-pressed={saved} className="rounded-md px-3">保存</button>
+ <button aria-pressed={saved} className="rounded-md px-3 anim-toggle-pop">保存</button>
```

## インストール

```sh
npm install -D koodori
```

### 動作環境

Studio とソース編集には Next.js 15.3 以上、React 19 以上、Tailwind CSS 4.1 以上、TypeScript 5 以上が必要です。

検証環境は Next.js 15.5.31（Webpack / Turbopack）、React 19.1、Tailwind CSS 4.1.6、Chrome 159 です。Next.js 16、Safari、Firefox、モバイル実機は未検証です。

### Next.js App Router での設定

グローバル CSS に Tailwind CSS と Koodori を読み込みます。

```css
/* src/app/globals.css */
@import 'tailwindcss';
@import 'koodori';
```

`next.config.mjs` では開発サーバーの起動時に `withKoodori` を適用します。設定例の `nextConfig` には既存の Next.js 設定を渡してください。`sources` には Studio による編集を許可するディレクトリを、プロジェクトルートからの相対パスで指定します。

```js
// next.config.mjs
const nextConfig = {};

export default async (phase, context) => {
  if (phase !== 'phase-development-server') return nextConfig;

  const { withKoodori } = await import('koodori/next');
  return withKoodori(nextConfig, { sources: ['src'] })(phase, context);
};
```

ルートレイアウトの `<body>` 内に `<Koodori />` を配置します。

```tsx
// src/app/layout.tsx
import type { ReactNode } from 'react';
import { Koodori } from 'koodori/react';
import './globals.css';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        {children}
        <Koodori />
      </body>
    </html>
  );
}
```

## Studio

`next dev` で起動したページから Studio を操作します。

| 操作 | 挙動 |
|---|---|
| 「要素を選択」または `Alt+M` | 要素選択モードに切り替える |
| クリック、ドラッグ、`Shift` + クリック | 単一要素を選択、範囲選択、選択対象を追加・除外する |
| プリセットにホバー、または候補にフォーカスした状態で `←` / `→` | 選択した要素上でプリセットをプレビューする |
| プリセットをクリック | プリセットを一時適用し、対象の UI を操作して挙動を確認する |
| 「適用」、または候補にフォーカスした状態で `Enter` | JSX の `className` に反映する |
| 「なし」を選択して「適用」 | 選択中のトリガーに対応するクラスを削除する |
| 取り消しボタン | 直前のソース編集を取り消す |
| `Esc` | 要素選択モードを解除する。候補パネルの表示中はパネルを閉じて選択を解除する |

自動プレビューは状態属性や表示位置を一時的に変更して再生します。実際のクリックやフォーム送信は発生しません。パネルの移動、リサイズ、別ウィンドウ表示は [Studio の操作仕様](docs/library/studio.md) を参照してください。

### ソース編集の範囲

- 書き込み対象は `sources` 配下の JSX / TSX ファイルです。既存の `className` は静的に特定できる部分を編集し、属性がなければ追加します。
- 取り消し履歴は開発サーバーのプロセス内で保持され、再起動時にリセットされます。
- Studio のソース編集はローカルでの利用を前提としています。開発サーバーを共有する場合は `withKoodori` と Studio のマウントを無効にしてください。

対応する `className` の形式や共通コンポーネントへの適用規則は [ソース編集の仕様](docs/library/source.md)、ブラウザやプリセットに関する制約は [ライブラリの制約](docs/library/README.md#既知の制約) を参照してください。

## アニメーション

ホバー、押下、オン・オフ、値の変更、選択、開閉、折りたたみ、通知、要素の追加、ビューポートへの進入、スクロール連動に対応する 75 種類のプリセットを提供します。`anim-*` クラスは JSX に直接指定できます。アニメーションの再生は `prefers-reduced-motion` に従います。

トリガー、状態属性、ユーティリティの一覧は [アニメーション仕様](docs/library/motions.md) を参照してください。

## 本番ビルド

Tailwind CSS は使用された `anim-*` ユーティリティと共通の CSS 定義を出力します。`<Koodori />` を使用すると、状態変化などを処理するランタイムがクライアントバンドルに追加されます。Next.js で計測したランタイムの増分は gzip 圧縮後で約 4.3 kB です。

Studio、JSX のマーカー付与、ソース編集 API（`/__koodori`）は開発サーバーでのみ有効です。CSS のみで動作するプリセットに限定する場合は `<KoodoriStudio />`、Tailwind CSS を使用しない構成では `koodori/motions.css` を利用できます。構成ごとの差分は [導入ガイド](docs/library/setup.md) を参照してください。

## デモ

ローカル開発には Node.js 22.18 以上を使用します。リポジトリのルートで以下を実行してください。

```sh
npm install
npm run dev
```

開発サーバーの URL は [http://127.0.0.1:4173](http://127.0.0.1:4173) です。Turbopack を使う場合は `npm run dev:turbo` を実行します。Studio の検証例と素材の出典は [よりみちの README](demo/README.md) を参照してください。

## 開発

| パス | 内容 |
|---|---|
| [`packages/koodori`](packages/koodori) | npm パッケージ |
| [`demo`](demo) | Next.js デモアプリケーション |
| [`docs`](docs/README.md) | 利用ガイドと設計資料 |
| [`tests`](tests)、[`scripts`](scripts) | テストと検証用スクリプト |

| コマンド | 用途 |
|---|---|
| `npm test` | テストの実行と生成済み CSS の整合性チェック |
| `npm run typecheck` | デモの型チェック |
| `npm run check:page` | 起動中のデモに対する Chrome でのプレビュー検証 |
| `npm run check:production` | 本番ビルドと開発時専用モジュールの混入検査 |

`packages/koodori/tailwind.css` の変更後は `npm run build:motion-css` で通常の CSS を再生成します。Studio の表示文言を変更した場合は [フォント生成スクリプト](scripts/build-studio-font.py) で同梱フォントのサブセットを再生成します。

## ライセンス

コードは [MIT License](LICENSE)、Studio に同梱する M PLUS Rounded 1c は [SIL Open Font License](packages/koodori/studio/fonts/OFL.txt) に従います。デモの素材のライセンスは [デモの README](demo/README.md#画像とフォント) を参照してください。
