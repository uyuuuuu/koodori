# 導入

`npm install -D koodori`のあと、3か所に書く。

```css
/* globals.css */
@import 'tailwindcss';
@import 'koodori';
```

```js
// next.config.mjs
const config = { /* 今の設定 */ };
export default async (phase, context) => {
  if (phase !== 'phase-development-server') return config;
  const { withKoodori } = await import('koodori/next');
  return withKoodori(config, { sources: ['src'] })(phase, context);
};
```

```tsx
// layout.tsx
import { Koodori } from 'koodori/react';
<body>{children}<Koodori /></body>
```

この3か所は、使う人が自分で書く。`npm install`では何も書き換えない（`postinstall`を持たない）。

- `basePath`を使うアプリでも、そのままで書き込める。書き込み口はいつも`/__koodori`に置く。
- 同じファイルに自分のTurbopackのルールがあるときは、そのルールに書き足す。
- 自分のPCで1人で使うことを前提にしている。書き込み口は`127.0.0.1`だけで受け、別のサイトからの要求は断るが、使う人を確かめる仕組みは持たない。開発サーバーをほかの人に見せるとき（ポート転送、共有のプレビュー）は、`<Koodori />`と`withKoodori`を外す。

## 使う入口ごとに要るもの

足りないものがあっても、使わない入口の分なら入れなくてよい（npmの依存は全部「任意」にしている）。

| 使うもの | 要るもの | 確認した版 |
|---|---|---|
| `koodori/motions.css`（素のCSS）、`setupMotion()` | なし | Chrome 159 |
| `koodori`（Tailwind用のCSS） | Tailwind CSS 4.1以上 | 4.1.6 |
| `koodori/react` | React 19以上 | 19.1.0 |
| `koodori/next`（Studioと書き込み） | 上のすべてと、Next.js 15.3以上、TypeScript 5以上 | Next.js 15.5.31、TypeScript 5.8.3 |

Next.js 16は試していない。

## 本番への影響

新しいNext.jsのプロジェクトに`npm pack`したものを入れ、`next build`の結果を比べた。

| 場所 | 本番に残るもの | 量（gzip後） |
|---|---|---|
| `<Koodori />` | 画面には何も出ない。`setupMotion()`だけが動く | JS +4.3KB |
| `<KoodoriStudio />`（どちらか1つを使う） | 空の部品 | JS +0.04KB |
| `setupMotion()`の働き | クラス、状態、並びの変化の監視、画面に入ったかの監視、click・change・pointerdown・pointermoveの受け取り。該当する要素に`data-anim-*`を付ける | 上に含む |
| CSS、動きを1つも使わないとき | `@keyframes`と`@property`の定義 | +1.3KB |
| CSS、動きを使ったとき | 使ったクラスだけ | 1つ試して+0.3KB |
| HTML | 書き込んだクラス名と、部品1つ分の印 | 約200バイト（圧縮前） |
| `next.config` | 元の設定をそのまま返す。書き込み用のサーバーも、TypeScriptも読まない | なし |
| Studio、`/__koodori`、`data-motion-id` | 入らない（`npm run check:production`で確かめる） | なし |
| `node_modules` | 組み立てには要る。`-D`で入れれば、本番で`next start`する側には要らない | 約350KB。配信はされない |

- 動きを減らす設定の人には、どの動きも再生しない。
- JSが読めなくても、内容は最初から見える。

### 2つの部品の使い分け

| 部品 | 使える動き | 本番のJS |
|---|---|---|
| `<Koodori />` | 75種すべて | 4.3KB |
| `<KoodoriStudio />` | CSSだけで動く41種。Studioもこの41種だけを出す | 0.04KB |

本番のソースを調べて自動で切り替える案は採らなかった。調べる範囲の外にクラスがあると、開発では動くのに本番だけ動かなくなる。

### `-D`で入れてよいか

よい。Tailwind本体と同じで、組み立てが終われば結果のCSSとJSだけが要る。`-D`はブラウザに届くファイルを変えない（量は同じ）。

- `next.config`の先頭で`import`すると、`-D`を外した環境の`next start`が止まる。上の書き方なら動く。
- `-D`を入れずに組み立てる環境では、Tailwindと同じく`dependencies`に入れる。

3か所とも外せば、影響は完全になくなる。残った`anim-`のクラスは、CSSがないので何もしない。

## パッケージの形

| 入口 | 中身 | 本番 |
|---|---|---|
| `koodori`（CSS） | Tailwindのユーティリティ | 使った分と、共通の定義 |
| `koodori/motions.css` | Tailwindを使わない場合の通常のCSS | 入る |
| `koodori`（JS） | 動きの一覧、`setupMotion()` | 入る |
| `koodori/react` | `<Koodori />`と`<KoodoriStudio />`。開発時だけStudioを読む | 前者は監視だけ、後者は空 |
| `koodori/next` | JSXへの番号付け、書き込み口 | 何もしない |

Studioが候補を試すには、使っていない動きのCSSも要る。`tailwind.css`が`@plugin`で一覧（`dev/every-class.txt`）を読ませ、`NODE_ENV`が`development`のときだけ全部を出す。

## 決めたこと

| 決めたこと | 理由 |
|---|---|
| パッケージは1つ | 版のずれが起きない。本番に要らないものは入口で分ければ混ざらない |
| 設定は`next.config`を包む関数で渡す | Next.jsのプラグインはこの形が一般的（`@next/mdx`、`next-intl`、Sentryなど）。中身を外から書き換えず、使う人が1行で付け外しできる |
| 編集画面と再生を、1つのパッケージの2つの部品に分ける | Theatre.jsはパッケージを2つに分けている。1つなら版がずれず、導入も1回で済む |
| 書き込み口は、開発サーバーが裏で立てる127.0.0.1の小さなサーバー | 導入先のアプリにAPIルートを足さずに済む。`rewrites`で同じ住所の`/__koodori`から使う |
| `instrumentation-client.ts`ではなく`layout.tsx`の部品 | Reactの準備が終わる前に属性を付けると、食い違いの警告が出る |
| WebpackとTurbopackの両方 | Next.js 16ではTurbopackが標準 |

両方のビルド方法で番号付け、適用、取り消しが動くことと、本番のビルドにStudioと書き込み口が入らないことを確認した（Next.js 15.5.31）。

## 確認すること

- [x] `next dev`と`next dev --turbopack`の両方で、適用と取り消しができる
- [x] `next build`の結果にStudioと`/__koodori`が入らない
- [x] `next build`のCSSに、使っていない動きが入らない
- [x] `next start`がTypeScriptを読まない
- [x] `-D`を消した環境で`next start`できる
- [x] `<KoodoriStudio />`で、本番に監視のJSが入らない
- [x] 別のオリジンからの書き込みを断る
