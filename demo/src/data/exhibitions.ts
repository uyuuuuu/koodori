export type Kind = 'landscape' | 'portrait' | 'still';
export type Area = 'east' | 'west';

export interface Exhibition {
  id: string;
  /** Object number in The Met collection. */
  art: number;
  width: number;
  height: number;
  alt: string;
  title: string;
  venue: string;
  area: Area;
  kind: Kind;
  start: string;
  end: string;
  /** Yen. 0 is free. */
  price: number;
  description: string;
}

export const kinds: Record<Kind, string> = { landscape: '風景', portrait: '人物', still: '静物' };
export const areas: Record<Area, string> = { east: '東京東部', west: '東京西部' };

/** The exhibitions and venues are fictional. */
export const exhibitions: Exhibition[] = [
  {
    id: 'fields', art: 436535, width: 564, height: 441, alt: 'ゴッホ《糸杉のある麦畑》',
    title: '風景のなかの風', venue: '清澄展示室', area: 'east', kind: 'landscape',
    start: '2027-01-09', end: '2027-02-07', price: 800,
    description: '木々や空の描き方から、絵の中の風を見つける小さな展覧会。',
  },
  {
    id: 'portrait', art: 436532, width: 490, height: 614, alt: 'ゴッホ《麦わら帽子をかぶった自画像》',
    title: '画家は自分をどう描いたか', venue: '坂下ギャラリー', area: 'west', kind: 'portrait',
    start: '2026-12-18', end: '2027-01-10', price: 0,
    description: '自画像を手がかりに、画家が自分に向けた視線をたどります。',
  },
  {
    id: 'table', art: 435882, width: 590, height: 466, alt: 'セザンヌ《りんごとサクラソウの鉢のある静物》',
    title: 'テーブルの上の小さな展覧会', venue: '北町アート室', area: 'east', kind: 'still',
    start: '2027-01-10', end: '2027-01-10', price: 500,
    description: '果物や植木鉢を描いた静物画を見ながら、ものの置き方と視線の動きを考えます。',
  },
  {
    id: 'costume', art: 436945, width: 448, height: 581, alt: 'マネ《闘牛士に扮したヴィクトリーヌ・ムーラン》',
    title: '肖像と衣装', venue: '灯台ギャラリー', area: 'west', kind: 'portrait',
    start: '2027-01-07', end: '2027-01-24', price: 1200,
    description: '衣装と身振りに注目し、肖像画の登場人物がまとう役柄を読み解きます。',
  },
  {
    id: 'toledo', art: 436575, width: 551, height: 621, alt: 'エル・グレコ《トレド風景》',
    title: '見覚えのない街を歩く', venue: '水路美術室', area: 'east', kind: 'landscape',
    start: '2027-01-06', end: '2027-01-31', price: 0,
    description: '実際の街と画家が描き直した街。その違いをたどる風景画の展示です。',
  },
  {
    id: 'flowers', art: 436121, width: 555, height: 441, alt: 'ドガ《花瓶のそばに座る女性》',
    title: '花のそばで座る', venue: '西荻小展示室', area: 'west', kind: 'portrait',
    start: '2027-01-09', end: '2027-01-11', price: 0,
    description: '人物と花、その両方に目を向けながら、一枚の絵をゆっくり観察します。',
  },
  {
    id: 'yellow', art: 436524, width: 587, height: 412, alt: 'ゴッホ《ひまわり》',
    title: '黄色の濃淡', venue: '雲間ギャラリー', area: 'east', kind: 'still',
    start: '2027-01-15', end: '2027-02-14', price: 600,
    description: 'ひまわりの花びらや背景を見比べながら、同じ色の中にある違いを探します。',
  },
  {
    id: 'stories', art: 437329, width: 573, height: 420, alt: 'プッサン《サビニの女たちの掠奪》',
    title: '絵の中で、誰が何を見ているのか', venue: '新橋アート室', area: 'east', kind: 'portrait',
    start: '2026-12-12', end: '2027-01-17', price: 900,
    description: '群像画の人物を一人ずつ追い、目線や手の動きが絵の物語をどう組み立てるかを紹介します。',
  },
  {
    id: 'wave', art: 45434, width: 596, height: 399, alt: '北斎《神奈川沖浪裏》',
    title: '波を見る、三つの距離', venue: '月島版画室', area: 'east', kind: 'landscape',
    start: '2027-01-09', end: '2027-03-07', price: 900,
    description: '離れて形を、近づいて線を、さらに寄って色の重なりを。同じ版画を三つの距離から見ます。',
  },
  {
    id: 'harvest', art: 435809, width: 588, height: 430, alt: 'ブリューゲル《穀物の収穫》',
    title: '昼休みの風景', venue: '深川小展示室', area: 'east', kind: 'landscape',
    start: '2026-12-05', end: '2027-01-24', price: 0,
    description: '働く人、食べる人、眠る人。畑のあちこちで過ごす昼の時間を探します。',
  },
  {
    id: 'pitcher', art: 437881, width: 549, height: 618, alt: 'フェルメール《水差しを持つ若い女》',
    title: '窓辺の光', venue: '神楽坂アート室', area: 'west', kind: 'portrait',
    start: '2027-01-20', end: '2027-02-28', price: 1000,
    description: '窓から入る光が、布や金属の上でどう変わるかを見ていきます。',
  },
  {
    id: 'fruit', art: 436293, width: 502, height: 613, alt: 'ファンタン＝ラトゥール《花と果物のある静物》',
    title: '朝の食卓', venue: '目白ギャラリー', area: 'west', kind: 'still',
    start: '2027-01-16', end: '2027-01-17', price: 0,
    description: '花と果物の置き方から、描かれていない人の気配を想像する2日間の展示です。',
  },
];
