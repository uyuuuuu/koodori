# koodori

Koodori は Tailwind CSS v4 向けの UI アニメーションライブラリです。Next.js の開発サーバーで Studio を有効にすると、対象要素上でのプレビューと JSX の `className` への書き込みができます。

## インストール

```sh
npm install -D koodori
```

## Next.js App Router での設定

```css
/* src/app/globals.css */
@import 'tailwindcss';
@import 'koodori';
```

`withKoodori` は開発サーバーの起動時に読み込みます。`sources` には、編集対象のディレクトリをプロジェクトルートからの相対パスで指定します。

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

`next dev` で起動し、Studio の「要素を選択」からプリセットをプレビュー・適用できます。`anim-*` ユーティリティを JSX に直接記述することもできます。

```tsx
<button className="anim-hover-lift">詳細</button>
```

Studio とソース編集 API は開発サーバーでのみ有効です。`<Koodori />` は本番環境でアニメーションランタイムを初期化します。

## エントリーポイントと依存関係

| エントリーポイント | 必要な依存関係 |
|---|---|
| `koodori/motions.css`、`koodori` の `setupMotion()` | なし |
| `koodori`（Tailwind CSS からのインポート） | Tailwind CSS 4.1 以上 |
| `koodori/react` | React 19 以上 |
| `koodori/next` を使う Studio 構成 | Next.js 15.3 以上、React 19 以上、Tailwind CSS 4.1 以上、TypeScript 5 以上 |

検証環境は Next.js 15.5.31（Webpack / Turbopack）、React 19.1、Tailwind CSS 4.1.6、Chrome 159 です。Next.js 16、Safari、Firefox、モバイル実機は未検証です。

Studio の操作と本番ビルドの詳細は [GitHub の README](https://github.com/uyuuuuu/koodori#readme)、ユーティリティの一覧は [アニメーション仕様](https://github.com/uyuuuuu/koodori/blob/main/docs/library/motions.md) を参照してください。

## ライセンス

コードは [MIT License](LICENSE)、Studio に同梱する M PLUS Rounded 1c は [SIL Open Font License](studio/fonts/OFL.txt) に従います。
