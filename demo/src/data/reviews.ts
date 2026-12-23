export interface Review { id: string; exhibition: string; name: string; stars: number; date: string; text: string; helpful: number }

/** Fictional, like the exhibitions. The footer says so. */
export const reviews: Review[] = [
  { id: 'r1', exhibition: 'harvest', name: 'みかげ', stars: 5, date: '2027-01-08', helpful: 14, text: '眠っている人を探しているうちに30分たっていました。双眼鏡の貸し出しがあります。' },
  { id: 'r2', exhibition: 'stories', name: '矢野', stars: 4, date: '2027-01-07', helpful: 9, text: '人物ごとの目線をたどる図が分かりやすい。土曜の昼は絵の前に列ができていました。' },
  { id: 'r3', exhibition: 'toledo', name: 'n_o', stars: 5, date: '2027-01-07', helpful: 11, text: '今の街の写真と並べてあって、どこを描き変えたのか自分で見つけられます。' },
  { id: 'r4', exhibition: 'portrait', name: '佐久間', stars: 3, date: '2027-01-05', helpful: 4, text: '絵は良いのですが、部屋が小さいので5人も入ると動きにくいです。平日の夕方がおすすめ。' },
  { id: 'r5', exhibition: 'harvest', name: 'ふじの', stars: 4, date: '2027-01-04', helpful: 7, text: '子どもと一緒に、梨を食べている人を数えて遊びました。ベビーカーのまま入れます。' },
  { id: 'r6', exhibition: 'costume', name: 'るり', stars: 4, date: '2027-01-07', helpful: 5, text: '衣装の縫い目まで拡大した写真があり、描き方と見比べられました。' },
  { id: 'r7', exhibition: 'stories', name: '高梨', stars: 5, date: '2026-12-26', helpful: 6, text: '1枚の絵だけで構成した展示は初めてでしたが、見終わるまで1時間かかりました。' },
  { id: 'r8', exhibition: 'portrait', name: 'タキ', stars: 4, date: '2026-12-23', helpful: 2, text: '帽子の黄色が印刷とまるで違います。無料なので帰り道に2回寄りました。' },
  { id: 'r9', exhibition: 'stories', name: '椎名', stars: 4, date: '2026-12-19', helpful: 3, text: '音声の案内は約20分。人物の番号が絵の横にあるので、聞きながら探せます。' },
];
