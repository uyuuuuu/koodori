<h1 align="center">
  <img src="https://raw.githubusercontent.com/uyuuuuu/koodori/main/docs/brand/koodori-readme.svg" alt="Koodori" width="480">
</h1>

**Koodori** (koh-oh-doh-ree, 小躍り) means "a little dance of joy" in Japanese.

KoodoriはTailwind CSS v4向けのUIアニメーションライブラリです。ボタンのホバー、タブの切り替え、ダイアログの開閉などに使える75種類の動きを、`anim-*`クラスで付けられます。

Next.jsの開発サーバーではページ上の要素を選んで動きを試せる「Studio」が使えます。選んだ動きを適用すると、JSXの`className`にクラスが追加されます。

```diff
- <button aria-pressed={saved} className="rounded-md px-3">保存</button>
+ <button aria-pressed={saved} className="rounded-md px-3 anim-toggle-pop">保存</button>
```

## インストール

```sh
npm install -D koodori
```

## セットアップ

Next.js（App Router）での設定例です。

### 1. CSSの読み込み

```css
/* src/app/globals.css */
@import 'tailwindcss';
@import 'koodori';
```

### 2. Next.jsの設定

`nextConfig`には既存の設定を入れ、`sources`にはStudioで編集するディレクトリをプロジェクトルートからの相対パスで指定します。

```js
// next.config.mjs
const nextConfig = {};

export default async (phase, context) => {
  // koodori/nextは開発サーバーでだけ読み込む
  if (phase !== 'phase-development-server') return nextConfig;

  const { withKoodori } = await import('koodori/next');
  return withKoodori(nextConfig, { sources: ['src'] })(phase, context);
};
```

### 3. コンポーネントの配置

ルートレイアウトの`<body>`内に`<Koodori />`を置きます。

```tsx
// src/app/layout.tsx
import { Koodori } from 'koodori/react';
import './globals.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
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

## Studioの使い方

`next dev`でページを開くと、画面の下に「要素を選択」ボタンが表示されます。

1. 「要素を選択」を押し、動きを付けたい要素をクリックします。ショートカットは`Alt+M`です。
2. 要素に合う動きの候補が並びます。候補にホバーすると、選んだ要素でプレビューが再生されます。
3. 候補をクリックすると、動きが一時的に付きます。ページを操作して確かめてください。
4. 「適用」を押すと、JSXにクラスが書き込まれます。直前の適用は取り消せます。

Studioはローカルでの利用を前提としています。ポート転送などで開発サーバーを共有するときは、`withKoodori`と`<Koodori />`を外してください。

複数の要素の選択やパネルの操作は[Studioのドキュメント](https://github.com/uyuuuuu/koodori/blob/main/docs/library/studio.md)、書き込める`className`の形式は[ソース編集のドキュメント](https://github.com/uyuuuuu/koodori/blob/main/docs/library/source.md)にあります。

## クラスの直接指定

Studioを使わずに、クラスを直接書くこともできます。

```tsx
<button className="anim-hover-lift">詳細</button>
<div role="tablist" className="anim-select-slide">…</div>
<dialog className="anim-open-slide anim-from-right duration-400">…</dialog>
```

再生時間とイージングはTailwind CSSの`duration-*`と`ease-*`で変更できます。アニメーションは`prefers-reduced-motion`の設定に従います。

## 動きの種類

| トリガー | クラス | 主な対象 |
|---|---|---|
| ホバー | `anim-hover-*` | ボタン、リンク、カード、画像 |
| プッシュ | `anim-press-*` | ボタン、リンク、カード |
| オンオフ | `anim-toggle-*` | スイッチ、チェックボックス、`aria-pressed`のあるボタン |
| 値の変更 | `anim-value-*` | スライダー |
| 選択 | `anim-select-*` | タブ、表示切り替え |
| 開閉 | `anim-open-*` | ダイアログ、メニュー、ドロワー |
| 折りたたみ | `anim-expand-*` | `<details>` |
| 通知 | `anim-notify-*` | 通知メッセージ、件数バッジ、入力エラー |
| 追加 | `anim-add-*` | リストなどに追加された要素 |
| 表示 | `anim-reveal-*` | スクロールして画面に入った要素 |
| スクロール連動 | `anim-scroll-*` | スクロール位置に合わせて動かす要素 |

全75種類のクラス名と動きは[アニメーション一覧](https://github.com/uyuuuuu/koodori/blob/main/docs/library/motions.md)にあります。

## 本番ビルド

Studioとソース編集の機能は本番ビルドには含まれません。本番では使ったクラスと共通定義のCSSに加えて、状態の変化を検出するJavaScript（gzip圧縮後で約4.3 kB）が読み込まれます。

`<Koodori />`の代わりに`<KoodoriStudio />`を置くと、CSSだけで動く41種類に絞られ、JavaScriptの増分は約0.04 kBになります。

## Tailwind CSSを使わない場合

`koodori/motions.css`を読み込むと、同じ`anim-*`クラスを使えます。

```js
import 'koodori/motions.css';
import { setupMotion } from 'koodori';

setupMotion();
```

`setupMotion()`は状態の変化を検出する関数です。CSSだけで動く41種類を使う場合は必要ありません。

## 動作環境

| 使う機能 | 必要なもの |
|---|---|
| `koodori/motions.css`、`setupMotion()` | なし |
| Tailwind CSSのクラス | Tailwind CSS 4.1以上 |
| `<Koodori />`、`<KoodoriStudio />` | React 19以上 |
| Studioとソース編集 | Next.js 15.3以上、React 19以上、Tailwind CSS 4.1以上、TypeScript 5以上 |

Next.js 15.5.31（Webpack、Turbopack）、React 19.1、Tailwind CSS 4.1.6、Chrome 159で動作を確認しています。Next.js 16、Safari、Firefox、モバイル端末の実機では未確認です。

## ライセンス

コードは[MIT License](https://github.com/uyuuuuu/koodori/blob/main/LICENSE)で公開しています。Studioに同梱しているフォント「M PLUS Rounded 1c」には、[SIL Open Font License](https://github.com/uyuuuuu/koodori/blob/main/packages/koodori/studio/fonts/OFL.txt)が適用されます。
