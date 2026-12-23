# よりみち

[Koodori](../README.md)を試すための、架空の展覧会案内です。展覧会、会場、感想はすべて架空で、予約と感想は送信も保存もされません。

リポジトリの一番上で`npm install`のあと`npm run dev`を実行すると、`http://127.0.0.1:4173`で開きます。Turbopackで動かすときは`npm run dev:turbo`です。

動きを付ける前と後を比べられるように、最初は動きを付けていません。適用すると、この`src`のファイルが書き換わります。設計は[docs/demo](../docs/demo/README.md)にあります。

## 画像と書体

作品の画像は[The Met Open Access](https://www.metmuseum.org/hubs/open-access)のもので、公開APIの`isPublicDomain`を確認しました。撮影の黒い縁を切り落としています。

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

書体はZen Kaku Gothic Newで、SIL Open Font Licenseです。
