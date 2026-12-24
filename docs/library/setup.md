# 導入ガイド

## Next.js App Router

```sh
npm install -D koodori
```

グローバル CSS に `@import 'koodori';` を追加し、ルートレイアウトに `<Koodori />` を配置します。`next.config.mjs` では開発サーバーの起動時に `withKoodori` を適用します。インストール時の設定ファイルの編集はありません。各ファイルの設定例は [Next.js App Router での設定](../../README.md#nextjs-app-router-での設定) を参照してください。

- `sources` には、ソース編集を許可するディレクトリをプロジェクトルートからの相対パスで指定します。
- `withKoodori` は既存の Turbopack ルールに JSX / TSX 用のローダーを追加します。
- ソース編集エンドポイントは `/__koodori` です。Next.js の `basePath` を設定している場合もルートからアクセスします。
- 編集サーバーは `127.0.0.1` で待ち受け、別オリジンからのリクエストを拒否します。ユーザー認証は提供されないため、ポート転送や共有プレビューを使用する場合は `withKoodori` と Studio のマウントを無効にしてください。

## エントリーポイント

依存関係はオプションの peer dependency として宣言されています。使用するエントリーポイントに応じて導入してください。

| エントリーポイント | 用途 | 必要な依存関係 |
|---|---|---|
| `koodori`（CSS） | Tailwind CSS の `anim-*` ユーティリティ | Tailwind CSS 4.1 以上 |
| `koodori/motions.css` | Tailwind CSS を使わずに読み込めるスタイルシート | なし |
| `koodori`（JavaScript） | プリセット情報、`setupMotion()` | なし |
| `koodori/react` | `<Koodori />`、`<KoodoriStudio />` | React 19 以上 |
| `koodori/next` | 開発時の JSX マーカー付与とソース編集 API | Studio 構成では Next.js 15.3 以上、TypeScript 5 以上、React 19 以上、Tailwind CSS 4.1 以上 |

Next.js 15.5.31、TypeScript 5.8.3、React 19.1.0、Tailwind CSS 4.1.6、Chrome 159 で検証しました。Next.js 16 は未検証です。

## 本番ビルド

Studio、ソース編集 API（`/__koodori`）、開発用の `data-motion-id` は開発サーバーでのみ有効になります。開発時は Studio から全候補をプレビューできるよう、`tailwind.css` の `@plugin` が `dev/every-class.txt` のクラスを生成対象に追加します。本番ビルドでは、Tailwind CSS が検出したユーティリティと共通の CSS 定義が出力されます。

以下は `npm pack` で生成したパッケージを新規の Next.js プロジェクトに導入し、`next build` の成果物を比較したときの増分です。

| 対象 | 本番ビルドでの挙動 | 増分 |
|---|---|---:|
| `<Koodori />` | `setupMotion()` を初期化 | JS 4.3 kB（gzip） |
| `<KoodoriStudio />` | 空のコンポーネント | JS 0.04 kB（gzip） |
| 共通 CSS | `@keyframes` と `@property` の定義 | CSS 1.3 kB（gzip） |
| 使用したユーティリティ | 検出されたクラスのスタイル | CSS 0.3 kB（gzip、プリセット 1 件での計測値） |
| HTML | アニメーションのクラス名とコンポーネントのマーカー | 約 200 バイト（圧縮前） |

`setupMotion()` はクラス、状態、要素の追加、ビューポートへの進入を監視します。`click`、`change`、`pointerdown`、`pointermove` のイベントも処理し、対象に `data-anim-*` 属性を付与します。アニメーションは `prefers-reduced-motion` に従い、JavaScript が読み込まれない場合もコンテンツは表示されます。

### React コンポーネント

| コンポーネント | Studio で表示されるプリセット | 本番での再生 |
|---|---:|---|
| `<Koodori />` | 75 種類 | CSS とランタイム |
| `<KoodoriStudio />` | 41 種類 | CSS のみ |

ルートレイアウトには、必要なプリセットに応じてどちらか一方を配置します。

### ビルド時の依存関係

ビルドに開発依存関係をインストールする環境では、`koodori` を `devDependencies` に含められます。設定例のように `koodori/next` を開発フェーズで動的にインポートすれば、`next start` の実行環境ではこのパッケージや TypeScript を参照しません。開発依存関係を除外してビルドする場合は `dependencies` に指定します。パッケージのインストールサイズは約 350 kB で、上表の配信サイズとは別の値です。

構成を解除する場合は、グローバル CSS のインポート、`withKoodori`、ルートレイアウトのコンポーネントを削除します。CSS の読み込みを解除した後は、残っている `anim-*` クラスによるアニメーションは適用されません。

## Next.js との統合

`withKoodori` は Next.js の設定をラップし、開発時に Webpack / Turbopack のローダーとソース編集用のリライトを追加します。React コンポーネントは `useEffect` で初期化し、ハイドレーション前の DOM 属性の変更を避けます。Next.js 15.5.31 の Webpack と Turbopack で、JSX マーカーの付与、適用、取り消しを検証しています。
