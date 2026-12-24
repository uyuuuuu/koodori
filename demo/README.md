# よりみち

「よりみち」は展覧会の検索、保存、予約などの UI を備えた Koodori のデモアプリケーションです。架空の展覧会、会場、感想を使用し、予約と感想投稿はブラウザ内でシミュレートします。

## ローカル起動

リポジトリのルートで実行します。

```sh
npm install
npm run dev
```

開発サーバーの URL は [http://127.0.0.1:4173](http://127.0.0.1:4173) です。Turbopack で起動する場合は `npm run dev:turbo` を実行します。

## Studio の検証

初期状態の UI には Koodori の `anim-*` クラスが付いていません。Studio でプリセットを選択・適用すると、`demo/src` 配下の JSX に変更が反映されます。操作方法は [Studio の利用手順](../README.md#studio)、対象コンポーネントと状態属性は [デモの仕様](../docs/demo/README.md) を参照してください。

## 画像とフォント

作品画像には The Met の公開 API で `isPublicDomain` が真のものを使用し、一部に含まれる撮影時の黒枠をトリミングしています。[The Met Open Access](https://www.metmuseum.org/hubs/open-access)

- Vincent van Gogh：[Wheat Field with Cypresses](https://www.metmuseum.org/art/collection/search/436535)、[Self-Portrait with a Straw Hat](https://www.metmuseum.org/art/collection/search/436532)、[Sunflowers](https://www.metmuseum.org/art/collection/search/436524)
- Paul Cézanne：[Still Life with Apples and a Pot of Primroses](https://www.metmuseum.org/art/collection/search/435882)
- Edouard Manet：[Mademoiselle V. . . in the Costume of an Espada](https://www.metmuseum.org/art/collection/search/436945)
- El Greco：[View of Toledo](https://www.metmuseum.org/art/collection/search/436575)
- Edgar Degas：[A Woman Seated beside a Vase of Flowers](https://www.metmuseum.org/art/collection/search/436121)
- Nicolas Poussin：[The Abduction of the Sabine Women](https://www.metmuseum.org/art/collection/search/437329)
- Katsushika Hokusai：[Under the Wave off Kanagawa](https://www.metmuseum.org/art/collection/search/45434)
- Pieter Bruegel the Elder：[The Harvesters](https://www.metmuseum.org/art/collection/search/435809)
- Johannes Vermeer：[Young Woman with a Water Pitcher](https://www.metmuseum.org/art/collection/search/437881)
- Henri Fantin-Latour：[Still Life with Flowers and Fruit](https://www.metmuseum.org/art/collection/search/436293)

フォントは Zen Kaku Gothic New を使用しています。ライセンスは SIL Open Font License です。
