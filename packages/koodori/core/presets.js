/** One list drives the CSS check, the candidates in Studio and the source editor. */
const P = (id, label, duration, targets, extra) => ({ id, label, trigger: id.slice(0, id.indexOf('-')), duration, targets, ...extra });
const action = ['button', 'link', 'card'];
// Everything that sits on the page can arrive on it. Layers and messages have their own way in.
const content = ['text', 'card', 'image', 'field', 'slider', 'disclosure', 'generic', 'button', 'link', 'toggle', 'choices'];

export const triggers = Object.freeze({
  hover: 'ホバー', press: 'プッシュ', toggle: 'オンオフ', value: '値の変更', select: '選択',
  open: '開閉', expand: '折りたたみ', notify: '通知', add: '追加', reveal: '表示', scroll: 'スクロール連動',
});

const icon = 'svg,[data-anim-part]';

// inline: works on an element laid out as plain inline text.
export const presets = Object.freeze([
  P('hover-lift', '浮く', 180, [...action, 'image']),
  P('hover-grow', '拡大', 200, [...action, 'image']),
  P('hover-nudge', '右に動く', 180, action),
  P('hover-tilt', '傾く', 240, [...action, 'image']),
  P('hover-thumb', 'つまみが拡大', 160, ['slider']),
  P('hover-follow', 'カーソルの方へ傾く', 160, ['button', 'card', 'image'], { script: true, shows: 1100 }),
  P('hover-magnet', 'カーソルに寄る', 160, ['button', 'link'], { script: true, shows: 1100 }),
  P('hover-underline', '下線が伸びる', 220, ['button', 'link'], { inline: true, draws: true }),
  P('hover-center', '下線が中央から伸びる', 220, ['button', 'link'], { inline: true, draws: true }),
  P('hover-fill', '色が左から広がる', 280, ['button', 'link'], { inline: true, draws: true }),
  P('hover-flood', '色が下から広がる', 280, ['button', 'link'], { inline: true, draws: true }),
  P('hover-roll', '文字が縦に入れ替わる', 340, ['button', 'link'], { oneLine: true }),
  P('hover-icon', 'アイコンが右に動く', 180, action, { needs: icon, inline: true }),
  P('hover-swap', 'アイコンが入れ替わる', 360, action, { needs: icon, inline: true }),
  P('hover-turn', 'アイコンが回る', 260, action, { needs: icon, inline: true }),
  P('hover-wiggle', 'アイコンが揺れる', 500, action, { needs: icon, inline: true }),
  P('hover-zoom', '画像が拡大', 400, [...action, 'image'], { needs: 'img', frame: true, inline: true }),
  P('hover-dim', 'ほかが薄くなる', 200, [...action, 'image', 'toggle'], { group: true, inline: true }),
  P('hover-wave', '隣も一緒に浮く', 240, [...action, 'image', 'toggle'], { group: true }),
  P('press-squish', '縮む', 120, action, { holds: true }),
  P('press-sink', '沈む', 100, action, { holds: true }),
  P('press-pop', '弾む', 240, action),
  P('press-ripple', '波紋が広がる', 520, action, { draws: true }),
  P('press-thumb', 'つまみが拡大', 160, ['slider'], { holds: true }),
  P('toggle-smooth', '徐々に変わる', 180, ['toggle'], { compares: true, inline: true }),
  P('toggle-spring', 'バネのように動く', 360, ['toggle'], { compares: true, moves: true, inline: true }),
  P('toggle-pop', 'アイコンが弾む', 300, ['toggle'], { inline: true }),
  P('toggle-burst', '弾んで輪が広がる', 480, ['toggle'], { needs: icon, inline: true }),
  P('toggle-turn', 'アイコンが回る', 320, ['toggle'], { needs: 'svg', shaped: true, inline: true }),
  P('toggle-melt', 'ぼけて入れ替わる', 260, ['toggle'], { needs: icon, inline: true }),
  P('toggle-draw', '左から順に表示', 220, ['toggle'], { needs: 'svg', lines: true, inline: true }),
  P('value-slide', 'スライド', 220, ['slider'], { inline: true }),
  P('value-spring', 'バネのようにスライド', 420, ['slider'], { inline: true }),
  P('select-slide', 'スライド', 220, ['choices'], { inline: true }),
  P('select-stretch', '伸びながらスライド', 320, ['choices'], { inline: true }),
  P('select-spring', 'バネのようにスライド', 420, ['choices'], { inline: true }),
  P('open-fade', 'フェード', 150, ['layer'], { out: 100 }),
  P('open-rise', '下からフェード', 240, ['layer'], { out: 140 }),
  P('open-drop', '上からフェード', 240, ['layer'], { out: 140 }),
  P('open-scale', '拡大', 200, ['layer'], { out: 120, side: true }),
  P('open-pop', '弾みながら拡大', 280, ['layer'], { out: 120, side: true }),
  P('open-slide', '端からスライド', 300, ['layer'], { out: 200, side: true }),
  P('open-unfold', '縦に開く', 240, ['layer'], { out: 120, side: true }),
  P('open-blur', 'ぼかし', 240, ['layer'], { out: 120 }),
  P('expand-height', '縦に開く', 220, ['disclosure'], { out: 160 }),
  P('expand-drop', '中身が下りながら開く', 260, ['disclosure'], { out: 160 }),
  P('expand-blur', 'ぼかしながら開く', 300, ['disclosure'], { out: 160 }),
  P('notify-fade', 'フェード', 200, ['message'], { out: 140 }),
  P('notify-rise', '下からフェード', 260, ['message'], { out: 140 }),
  P('notify-slide', '端からスライド', 260, ['message'], { out: 160, side: true }),
  P('notify-pop', '弾みながら拡大', 300, ['message'], { out: 140, side: true }),
  P('notify-bump', '数字が弾む', 260, ['badge'], { plays: 'text' }),
  P('notify-roll', '数字が下から出る', 280, ['badge'], { plays: 'text' }),
  P('notify-shake', '左右に揺れる', 300, ['field'], { plays: 'invalid' }),
  P('add-fade', 'フェード', 300, ['card'], { list: true }),
  P('add-rise', '下からフェード', 360, ['card'], { list: true }),
  P('add-open', '縦に開く', 320, ['card'], { list: true }),
  P('add-flash', '色が付いて消える', 1200, ['card'], { list: true, draws: true }),
  P('reveal-fade', 'フェード', 400, content, { inline: true }),
  P('reveal-rise', '下からフェード', 480, content),
  P('reveal-drop', '上からフェード', 480, content),
  P('reveal-slide', '左からフェード', 480, content),
  P('reveal-right', '右からフェード', 480, content),
  P('reveal-scale', '拡大', 420, content),
  P('reveal-pop', '弾みながら拡大', 520, content),
  P('reveal-blur', 'ぼかし', 480, content, { inline: true }),
  P('reveal-wipe', '左から順に表示', 600, content),
  P('reveal-soft', 'にじみながら表示', 800, content),
  P('reveal-up', '下から順に表示', 640, content),
  P('reveal-flip', '奥から起き上がる', 640, content),
  P('reveal-settle', '画像が縮みながら表示', 800, ['card', 'image'], { needs: 'img', frame: true }),
  P('scroll-rise', '下からフェード', 900, content),
  P('scroll-zoom', '拡大', 900, content),
  P('scroll-drift', '画像がずれて動く', 1100, ['card', 'image'], { needs: 'img', frame: true }),
  P('scroll-leave', '離れるときにフェード', 900, content),
]);

/** Motions that need setupMotion() to notice a moment. The rest are only CSS. */
export const needsScript = ({ trigger, id, script }) => Boolean(script) || ['value', 'select', 'reveal', 'add'].includes(trigger)
  || ['press-pop', 'press-ripple', 'notify-bump', 'notify-roll', 'notify-shake'].includes(id) || (trigger === 'toggle' && !['toggle-smooth', 'toggle-spring'].includes(id));

export const getPreset = id => presets.find(preset => preset.id === id);
export const motionClass = id => {
  if (!getPreset(id)) throw new Error(`Unknown motion preset: ${id}`);
  return `anim-${id}`;
};
export const recommend = (target, trigger) => presets.filter(preset => preset.targets.includes(target) && (!trigger || preset.trigger === trigger));

const names = Object.keys(triggers).join('|');
const motionPattern = new RegExp(`^anim-(?:(?:${names})-[a-z-]+|once|delay-\\d+|from-(?:top|right|bottom|left))$`);

/** Tailwind's own way to give a class to the children: all of them, the first or the last. */
const CHILDREN = { '': '', each: '*:', first: '*:first:', last: '*:last:' };
export const placesWithin = Object.keys(CHILDREN);
export const withinClass = (within, name) => CHILDREN[within] + name;
/** `*:first:anim-hover-grow` is the motion `anim-hover-grow` of the first child. */
export function readClass(value) {
  const within = placesWithin.findLast(key => value.startsWith(CHILDREN[key]));
  return { within, name: value.slice(CHILDREN[within].length) };
}
export const isMotionClass = value => motionPattern.test(readClass(value).name);

/** Classes that are replaced together when a motion of this trigger is written. */
export function belongsTo(trigger, name) {
  // These use the element's one animation, so one takes the place of the other.
  const arrives = ['reveal', 'scroll', 'add'].includes(trigger);
  return name.startsWith(`anim-${trigger}-`) || (arrives && /^anim-(reveal|scroll|add)-/.test(name))
    || (arrives && /^anim-delay-\d+$/.test(name))
    || ((trigger === 'open' || trigger === 'notify') && /^anim-from-/.test(name));
}
