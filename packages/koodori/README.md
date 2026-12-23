# koodori

**Koodori** (koh-oh-doh-ree, 小躍り) means "a little dance of joy" in Japanese.

自分のページの上で動きを選び、Tailwindのクラスとしてソースに書くツール。

```powershell
npm install -D koodori
```

そのあと、3か所に書き足す。

```css
@import 'tailwindcss';
@import 'koodori';
```

```js
// next.config.mjs。開発のときだけ読むので、-Dで入れても本番で困らない
const config = { /* 今の設定 */ };
export default async (phase, context) => {
  if (phase !== 'phase-development-server') return config;
  const { withKoodori } = await import('koodori/next');
  return withKoodori(config, { sources: ['src'] })(phase, context);
};
```

```tsx
import { Koodori } from 'koodori/react';
<body>{children}<Koodori /></body>
```

クラスを手で書いても動く。

```tsx
<div role="tablist" className="anim-select-slide">…</div>
<dialog className="anim-open-slide anim-from-right duration-400">…</dialog>
```

Studioと書き込み口は`next dev`のときだけ動く。

## 要るもの

| 使うもの | 要るもの |
|---|---|
| `koodori/motions.css`、`setupMotion()` | なし |
| `koodori`（Tailwind用のCSS） | Tailwind CSS 4.1以上 |
| `koodori/react` | React 19以上 |
| `koodori/next`（Studioと書き込み） | 上のすべてと、Next.js 15.3以上、TypeScript 5以上 |

確かめたのは、Next.js 15.5.31（WebpackとTurbopack）、React 19.1、Tailwind CSS 4.1.6、Chrome 159。Next.js 16、Safari、Firefox、スマホの実機ではまだ確かめていない。

使い方、動きの一覧、今の限界は[GitHubのREADME](https://github.com/uyuuuuu/koodori#readme)にある。

## ライセンス

[MIT License](LICENSE)。Studioの書体（M PLUS Rounded 1c）だけは[SIL Open Font License](studio/fonts/OFL.txt)。
