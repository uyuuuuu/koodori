# アニメーション仕様

プリセットのクラス名は `anim-{trigger}-{preset}` です。一つの要素に、トリガーごとに一つのプリセットを指定できます。

## プリセット一覧

| トリガー | クラス | Studio の表示名 | 挙動 | 時間（ms） |
|---|---|---|---|---:|
| ホバー | `anim-hover-lift` | 浮く | 2px上がる | 180 |
| | `anim-hover-grow` | 拡大 | 1.03倍 | 200 |
| | `anim-hover-nudge` | 右に動く | 全体が3px進む | 180 |
| | `anim-hover-icon` | アイコンが右に動く | 中のアイコンだけ3px進む | 180 |
| | `anim-hover-swap` | アイコンが入れ替わる | 右へ消え、左から入り直す | 360 |
| | `anim-hover-turn` | アイコンが回る | 90度回る。離すと戻る | 260 |
| | `anim-hover-wiggle` | アイコンが揺れる | 上端を軸に左右へ4回 | 500 |
| | `anim-hover-underline` | 下線が伸びる | 文字と同じ色の線が左から伸び、離すと右へ抜ける。ボタンでは端ではなく文字のすぐ下に引く | 220 |
| | `anim-hover-center` | 下線が中央から伸びる | 中央から両端へ | 220 |
| | `anim-hover-fill` | 色が左から広がる | 文字色を薄くした色が左から広がり、離すと右へ抜ける | 280 |
| | `anim-hover-flood` | 色が下から広がる | 文字色を薄くした色が下から満ちる | 280 |
| | `anim-hover-roll` | 文字が縦に入れ替わる | 同じ文字が下から上へ入れ替わる。1行の文字だけ | 340 |
| | `anim-hover-zoom` | 画像が拡大 | 枠はそのままで中の画像が1.04倍 | 400 |
| | `anim-hover-dim` | ほかが薄くなる | 並びのうち、乗せた1つ以外を薄くする。並びの親に付く | 200 |
| | `anim-hover-wave` | 隣も一緒に浮く | 乗せた1つが6px、両隣が3px浮く。並びの親に付く | 240 |
| | `anim-hover-thumb` | つまみが拡大 | スライダーのつまみだけ1.15倍 | 160 |
| | `anim-hover-tilt` | 傾く | 2度傾く | 240 |
| | `anim-hover-follow` | カーソルの方へ傾く | カーソルのある側が手前に起きる。小さいものほど大きく傾け（5〜18度）、どの大きさでも同じくらいに見せる。160ms遅れて追う | 160 |
| | `anim-hover-magnet` | カーソルに寄る | カーソルの方へ最大6px寄る。160ms遅れて追う | 160 |
| プッシュ | `anim-press-squish` | 縮む | 0.97倍。離すと戻る | 120 |
| | `anim-press-sink` | 沈む | 2px下がる | 100 |
| | `anim-press-pop` | 弾む | 離したあと一度だけ弾む | 240 |
| | `anim-press-ripple` | 波紋が広がる | 押した位置から、文字色を薄くした円が広がる。背景も枠もない文字だけのリンクでは、端で切れないように直径64pxの丸を文字の外まで広げる | 520 |
| | `anim-press-thumb` | つまみが拡大 | つかんでいる間、スライダーのつまみだけ1.25倍 | 160 |
| オンオフ | `anim-toggle-smooth` | 徐々に変わる | 今ある変化の間をつなぐ | 180 |
| | `anim-toggle-spring` | バネのように動く | 同じ変化を、ばねのようにつなぐ | 360 |
| | `anim-toggle-pop` | アイコンが弾む | オンになったアイコンが弾む | 300 |
| | `anim-toggle-burst` | 弾んで輪が広がる | アイコンが弾み、同じ色の輪が外へ消える | 480 |
| | `anim-toggle-turn` | アイコンが回る | 90度手前から回って止まる。丸だけのアイコンには出さない | 320 |
| | `anim-toggle-melt` | ぼけて入れ替わる | 薄さ、大きさ、ぼかしを一緒に変えて出る | 260 |
| | `anim-toggle-draw` | 左から順に表示 | オンになったアイコンが、書くように左から出る。線だけで描いたアイコンに使う | 220 |
| 値の変更 | `anim-value-slide` | スライド | スライダーのつまみと塗りが、前の値から新しい値まで滑る | 220 |
| | `anim-value-spring` | バネのようにスライド | 少し行き過ぎて戻る | 420 |
| 選択 | `anim-select-slide` | スライド | 選択の背景や下線が次へ滑る | 220 |
| | `anim-select-stretch` | 伸びながらスライド | 進む側が先に伸び、後ろが追いつく | 320 |
| | `anim-select-spring` | バネのようにスライド | 少し行き過ぎて戻る | 420 |
| 開閉 | `anim-open-fade` | フェード | 透明から | 開150 閉100 |
| | `anim-open-scale` | 拡大 | 0.96倍から。開いた元の側を起点にする | 開200 閉120 |
| | `anim-open-pop` | 弾みながら拡大 | 0.9倍から少し行き過ぎて止まる | 開280 閉120 |
| | `anim-open-rise` | 下からフェード | 12px下から | 開240 閉140 |
| | `anim-open-drop` | 上からフェード | 12px上から | 開240 閉140 |
| | `anim-open-slide` | 端からスライド | 自分の幅だけ外から | 開300 閉200 |
| | `anim-open-unfold` | 縦に開く | 開いた元の側から順に見える。閉じるときは薄くなるだけ | 開240 閉120 |
| | `anim-open-blur` | ぼかし | 8pxのぼかしから。閉じるときは薄くなるだけ | 開240 閉120 |
| 折りたたみ | `anim-expand-height` | 縦に開く | 0から中身の高さへ | 開220 閉160 |
| | `anim-expand-drop` | 中身が下りながら開く | 高さに加え、中身が6px上から | 開260 閉160 |
| | `anim-expand-blur` | ぼかしながら開く | 高さに加え、中身が6pxのぼかしから | 開300 閉160 |
| 通知 | `anim-notify-fade` | フェード | 透明から | 開200 閉140 |
| | `anim-notify-rise` | 下からフェード | 12px下から | 開260 閉140 |
| | `anim-notify-slide` | 端からスライド | 近い端から入る | 開260 閉160 |
| | `anim-notify-pop` | 弾みながら拡大 | 0.9倍から少し行き過ぎて止まる | 開300 閉140 |
| | `anim-notify-bump` | 数字が弾む | 文字が変わったとき1.25倍 | 260 |
| | `anim-notify-roll` | 数字が下から出る | 文字が変わったとき、下から入る | 280 |
| | `anim-notify-shake` | 左右に揺れる | `aria-invalid`になったとき左右に4px | 300 |
| 表示 | `anim-reveal-fade` | フェード | 透明から | 400 |
| | `anim-reveal-rise` | 下からフェード | 12px下から | 480 |
| | `anim-reveal-drop` | 上からフェード | 12px上から | 480 |
| | `anim-reveal-slide` | 左からフェード | 16px左から | 480 |
| | `anim-reveal-right` | 右からフェード | 16px右から | 480 |
| | `anim-reveal-scale` | 拡大 | 0.9倍から | 420 |
| | `anim-reveal-pop` | 弾みながら拡大 | 0.85倍から少し行き過ぎて止まる | 520 |
| | `anim-reveal-blur` | ぼかし | 6pxのぼかしから | 480 |
| | `anim-reveal-wipe` | 左から順に表示 | 左から右へ順に見える。1行の文字でも動きが分かる | 600 |
| | `anim-reveal-soft` | にじみながら表示 | 左から、端をぼかしたマスクで見せる | 800 |
| | `anim-reveal-up` | 下から順に表示 | 下から上へ順に見える | 640 |
| | `anim-reveal-flip` | 奥から起き上がる | 下の辺を軸に、奥へ80度倒れた状態から立ち上がる。下の辺は動かない | 640 |
| | `anim-reveal-settle` | 画像が縮みながら表示 | 枠はそのままで、中の画像が1.12倍から元の大きさへ | 800 |
| 追加 | `anim-add-fade` | フェード | 並びに足されたとき、透明から | 300 |
| | `anim-add-rise` | 下からフェード | 12px下から | 360 |
| | `anim-add-open` | 縦に開く | 高さ0から。下の行も滑らかに下がる | 320 |
| | `anim-add-flash` | 色が付いて消える | 文字色を薄くした色が付き、1.2秒で消える | 1200 |
| スクロール連動 | `anim-scroll-rise` | 下からフェード | 入ってくる間、40px下から元の位置へ | 位置で決まる |
| | `anim-scroll-zoom` | 拡大 | 入ってくる間、0.86倍から1倍へ | 同上 |
| | `anim-scroll-drift` | 画像がずれて動く | 枠の中の画像が、ページより遅く動く | 同上 |
| | `anim-scroll-leave` | 離れるときにフェード | 上へ出ていく間に薄くなる | 同上 |

操作への反応は 300 ms 以下を基本とし、開閉プリセットでは閉じるアニメーションを短く設定しています。

## 状態の判定

| 状態 | セレクター・属性・DOM の変化 |
|---|---|
| オン | `:checked`、`aria-pressed`、`aria-checked`、`data-state="checked"`または`"on"` |
| 選択中 | `aria-selected`、`aria-current`、`aria-checked`、`aria-pressed`、`:checked`、`data-state="active"`または`"on"` |
| 開いている | `dialog[open]`、`:popover-open`、`details[open]`、`data-state="open"` |
| 表示 | `hidden` 属性の削除、または DOM への要素追加 |
| 入力の誤り | `aria-invalid="true"` |

## CSS での再生

CSS だけで動作するのは `hover` 系（`follow` と `magnet` を除く）、`press-squish`、`press-sink`、`press-thumb`、`toggle-smooth`、`toggle-spring`、`open` 系、`expand` 系、`scroll` 系、`notify-fade`、`notify-rise`、`notify-slide`、`notify-pop` です。

- 開くときは `@starting-style`、閉じるときは `display` と `overlay` に対する `allow-discrete` を使用します。`close()` の実行後もトランジションの終了まで表示を保ちます。
- `data-state` の開閉はキーフレームで再生します。Radix は閉じるアニメーションが終わるまで要素を保持します。
- `details` の折りたたみには `::details-content` と `interpolate-size` を使用します。非対応ブラウザでは即時に開閉します。

## JavaScript ランタイム

| プリセット | `setupMotion()` の処理 |
|---|---|
| `reveal` | `data-anim-seen` を待機中は `wait`、進入時は `run`、完了時は `done` に設定。ビューポートの下へ完全に出た時点で待機状態に戻す |
| `press-pop`、`press-ripple`、`toggle-pop`、`toggle-burst`、`toggle-turn`、`toggle-melt`、`toggle-draw`、`bump`、`roll`、`shake` | 状態変化時に `data-anim-run` を付与し、再生後に削除 |
| `hover-follow`、`hover-magnet` | マウスポインターの位置を `--anim-px` と `--anim-py` に反映 |
| `value` | 変更前のつまみの位置を記録し、オフセットを `--anim-thumb-x` に反映 |
| `add` | グループに追加された要素に `data-anim-run` を付与 |
| `select` | 選択前のインジケーターを一時要素に複製し、移動後に削除 |

初期化時にページ全体を走査し、以降はクラスの変更と要素の追加・削除があった範囲を確認します。状態変化をトリガーとするプリセットは変化時に再生します。ランタイムの状態は `data-anim-*` 属性で管理し、既存の `className` はそのまま使用します。

`reveal` は対象がビューポートの下から進入するたびに再生します。初回だけ再生する場合は `anim-once` を指定します。JavaScript が読み込まれない場合もコンテンツは表示されます。再生は `prefers-reduced-motion` に従います。

## ユーティリティと CSS 変数

- 再生時間とイージングには Tailwind CSS の `duration-*` と `ease-*` を指定します。閉じるときの時間は `--anim-out` で指定できます。
- 移動量、拡大率、角度などは `--anim-lift`、`--anim-grow`、`--anim-sink`、`--anim-nudge`、`--anim-tilt`、`--anim-zoom`、`--anim-rise`、`--anim-slide`、`--anim-bump`、`--anim-shake` で調整できます。
- `anim-from-top`、`anim-from-right`、`anim-from-bottom`、`anim-from-left` は、`open-slide` と `notify-slide` の進入方向、または `open-scale` と `notify-pop` の拡大起点を指定します。Studio は開くボタンの位置または最寄りの画面端に基づいて指定します。
- 順次再生では親に `anim-stagger` または `anim-stagger-reverse` を指定するか、各要素に `anim-delay-0` から `anim-delay-7` を指定します。遅延は 1 段階につき 60 ms です。
- アイコン用プリセットの既定の対象は子孫の `svg` です。別の要素を対象にする場合は `data-anim-part` を付けます。

### 要素の追加

既存グループに追加された要素を再生対象とし、複数件の同時追加は 1 件につき 50 ms ずつ遅延させます。初期描画、グループ全体の再作成、要素の削除は対象外です。

### 合成時の描画

拡大・回転などの終了時に文字がずれて見えるのを抑えるため、対象のスタイルに `will-change` を指定し、停止時も同じ描画方式を維持します。対象は大きさ、角度、奥行きを変えるプリセットと、変化後の状態を保持するホバー・押下です。画像のフェードにも適用します。

`will-change` はスタッキングコンテキストや文字のエッジの描画に影響する場合があります。固定位置の基準が変わるため、`position: fixed` の子孫を持つ要素への指定は対象外です。

### スライダーの値の変更

`<input type="range">` の値は即時に更新し、つまみの表示位置を変更前の位置からアニメーションさせます。

- `::-webkit-slider-thumb` と `::-moz-range-thumb` の `translate` を更新します。標準のつまみとカスタムスタイルの両方が対象です。
- トラックの塗りを `style={{ '--at': '30%' }}` のような CSS 変数で指定している場合は、値に連動して変わる変数も同じ速度で更新します。ブラウザ標準のトラックではつまみだけが移動します。
- ドラッグ時の移動が 6 px 未満の場合、つまみは即時に追従します。`step` が大きいスライダーでは段階間の移動を補間します。
- 対象は横向きのスライダーです。

### グループに適用するホバー

`hover-dim` と `hover-wave` は 3 要素以上のグループに適用します。Studio でグループ内の要素を選択すると候補に表示され、適用時は親要素にクラスを書き込みます。各要素には個別のホバープリセットを指定できます。

### スクロールとビューポートへの進入

「表示」はビューポートに入った時点から時間で進行します。「スクロール連動」は CSS の `view()` タイムラインを使用し、スクロール位置に応じて進行します。「追加」も含め、同じ `animation` プロパティを使用するため、1 要素につきいずれか 1 系統を指定します。

- 進入時のプリセットは要素が完全に表示された時点で再生を完了します。ビューポートから離れるプリセットは上端から出るときに再生します。
- 画像のフレームをスクロールコンテナにしないため、`overflow: clip` を使用し、フレーム自身のタイムラインを参照します。
- スクロール駆動アニメーションに対応しないブラウザでは、コンテンツを初期状態から表示します。
- スクロールできないモーダル、`position: fixed` の内側、`overflow: hidden` の内側では、Studio はスクロール連動の候補を表示しません。「下からフェード」と「拡大」は対象が最初から完全に見えている場合、「離れるときにフェード」は対象が上端から離れない場合も候補から除外します。

## CSS の競合

本番用 CSS を Chromium で検証した結果です。

| 既存クラス | 追加するクラス | 結果 |
|---|---|---|
| `transition-colors duration-300` | `anim-hover-lift` | 両方を適用。再生時間は `duration-300` に従う |
| `hover:scale-105` | `anim-hover-lift` | 対象のプロパティが異なるため併用可能 |
| `animate-pulse` | `anim-reveal-rise` | 進入時に `anim-reveal-rise` を適用し、終了後に `animate-pulse` を再開 |
| `hover:-translate-y-1` | `anim-hover-lift` | 既存の変換が優先され、4 px 上へ移動 |
| `hover:rotate-6` | `anim-hover-tilt` | 既存の回転が優先 |
| `active:scale-90` | `anim-press-squish` | 既存の拡大率が優先 |
| `hover:underline` | `anim-hover-underline` | 下線を 2 本表示 |

競合するクラスを併記すると、本番の HTML と CSS に両方が残ります。Studio の「入れ替える」で対象の既存クラスを削除できます。検出条件は [Studio の競合検査](studio.md#css-の競合検査) を参照してください。

- `translate` と `scale` は Tailwind CSS の既存値を基準に変化させます。
- `hover-underline`、`hover-fill`、`press-ripple` は背景に描画します。波紋は下線や色の上に重ねます。背景画像やグラデーションのある要素では候補から除外します。下線の高さは `--anim-underline-y` を使用します。
- 同じ要素で `open` と `reveal`、または `open` と `notify` を併用する構成は対象外です。
- `transition-none` を指定した要素では再生を無効にします。

## 対応ブラウザ

Chromium で検証しています。`interpolate-size` などの必要な CSS 機能が利用できない場合、該当するアニメーションを省略して状態を切り替えます。
