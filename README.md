<h1 align="center">
  <img src="docs/brand/koodori-readme.svg" alt="Koodori" width="560">
</h1>

自分のページの要素を選ぶと、その要素に合う動きを実物で見比べられ、選んだものがTailwindのクラスとしてソースに書かれる開発者向けのツールです。名前は「小躍り」から付けました。

```diff
- <button aria-pressed={saved} className="rounded-md px-3">保存</button>
+ <button aria-pressed={saved} className="rounded-md px-3 anim-toggle-pop">保存</button>
```

```powershell
npm install -D koodori
```

入れたあとに書き足すものは[自分のプロジェクトに入れる](#自分のプロジェクトに入れる)にあります。

先に試すだけなら、このリポジトリのデモが使えます。

```powershell
npm install
npm run dev
```

Node.js 22.18以上が必要です。`http://127.0.0.1:4173`で、架空の展覧会案内[「よりみち」](demo/README.md)が開きます。

## 使い方

1. 画面下の「要素を選択」を押す。Alt+Mでも始められる。
2. 要素をクリックする。ドラッグで複数、Shift+クリックで足し引きできる。
3. 候補に乗せると、ページの実物が動く。左右キーでも比べられる。
4. 候補を押すと、実物に付いたままになる。自分のカーソルで試せる。
5. 「適用」かEnterでソースに書く。
6. 戻すときは取り消しボタン、外すときは「なし」を選んで適用する。Escで終わる。

パネルが要素に重なるときは、上のハンドルで動かすか、右の角で縮める。名前だけの表示まで小さくできます。別ウィンドウにも出せます。

候補を比べるだけなら、保存や送信などの操作は起こりません。実物を自分で押したときは、本物のボタンとして動きます。

デモで最初に試すなら、保存ボタン、「開催中」の切り替え、「終了が近い順」のメニュー、よくある質問が分かりやすいです。カードを右から左へ囲むと、その順に現れる動きを付けられます。

## 動き

| きっかけ | 使う場面 | 数 |
|---|---|---:|
| ホバー | ボタン、カード、画像、スライダー | 19 |
| プッシュ | ボタン、カード、スライダー | 5 |
| オンオフ | スイッチ、チェックボックス、ラジオ、お気に入り | 7 |
| 値の変更 | スライダー | 2 |
| 選択 | タブ、表示の切り替え | 3 |
| 開閉 | モーダル、メニュー、引き出し、吹き出し | 8 |
| 折りたたみ | 開閉、入力の注意 | 3 |
| 通知 | 通知、件数、入力の誤り | 7 |
| 追加 | 並びに足された行やカード | 4 |
| 表示 | 見出し、カード、画像 | 13 |
| スクロール連動 | 見出し、カード、画像 | 4 |

クラス名と値は[docs/library/motions.md](docs/library/motions.md)にあります。クラスは手で書いても動きます。動きを減らす設定の人には再生しません。

## 自分のプロジェクトに入れる

`npm install -D koodori`のあと、3か所に書き足します。`npm install`が設定やソースを書き換えることはありません。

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

外すときは、この3か所を消します。本番に入るのは、使った動きのCSSと約4.3KBのJSです。選ぶ画面と書き込みの仕組みは入りません。JSがほとんど要らない使い方と、CSSだけの使い方は[導入](docs/library/setup.md)にあります。

### 確かめた環境

| 対象 | 版 |
|---|---|
| Next.js | 15.5.31（WebpackとTurbopack） |
| React | 19.1 |
| Tailwind CSS | 4.1.6 |
| ブラウザ | Chrome 159 |

Next.js 16、Safari、Firefox、スマホの実機ではまだ確かめていません。

### 使う前に知っておくこと

- 適用すると、`sources`で指定したフォルダのJSXが書き換わります。差分はGitで確かめられます。
- 自分のPCで1人で使うためのものです。開発サーバーをほかの人に見せるときは、`withKoodori`と`<Koodori />`を外してください。
- 変数だけで組み立てた`className`には書き込まず、理由を表示します。
- 取り消しの記録は、開発サーバーを止めると消えます。

ほかの制限は[今の限界](docs/library/README.md#今の限界)にあります。

## リポジトリの中身

| 場所 | 役割 |
|---|---|
| [`packages/koodori`](packages/koodori) | ライブラリ本体。npmに出すのはここだけ |
| [`demo`](demo) | デモ「よりみち」 |
| [`docs`](docs/README.md) | 使い方と設計 |
| `tests`、`scripts` | 自動テストと、ブラウザでの確認 |

```powershell
npm test
npm run typecheck
npm run check:page         # 開発サーバーの起動中に。全部の動きを本物のChromeで操作して確かめる
npm run check:production   # 本番のビルドに、開発用のものが混ざっていないか調べる
```

`packages/koodori/tailwind.css`を変えたら`npm run build:motion-css`、選ぶ画面の文言を変えたら`scripts/build-studio-font.py`で文字を作り直します。

## ライセンス

コードは[MIT License](LICENSE)です。同梱の書体M PLUS Rounded 1cは[SIL Open Font License](packages/koodori/studio/fonts/OFL.txt)に従います。デモの画像と書体は[demo/README.md](demo/README.md)に書いています。
