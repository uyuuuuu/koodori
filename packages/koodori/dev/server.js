import { createHash, randomUUID } from 'node:crypto';
import { readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import { belongsTo, getPreset, isMotionClass, motionClass, placesWithin, readClass, triggers, withinClass } from '../core/presets.js';
import { enumerateTargets, spreadWithoutClass } from './instrument.js';
import { editClasses } from './source-classes.js';

const digest = text => createHash('sha256').update(text).digest('hex');
const validId = /^[a-zA-Z0-9_:-]{1,100}$/;
const safeWithin = (root, file) => { const rel = path.relative(root, file); return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };
const stores = globalThis[Symbol.for('koodori.undo-stores')] ??= new Map();

async function walk(root, folder) {
  const resolved = await realpath(folder);
  if (!safeWithin(root, resolved)) throw new Error('Source directory is outside project root.');
  const files = [];
  for (const entry of await readdir(resolved, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(resolved, entry.name);
    if (entry.isDirectory()) files.push(...await walk(root, full));
    else if (/\.[jt]sx$/i.test(entry.name)) files.push(full);
  }
  return files;
}
function findTargets(root, file, text, ids) {
  return enumerateTargets(root,file,text).filter(target=>ids.has(target.id)).map(target=>{
    const { node, source } = target;
    const cls = node.attributes.properties.filter(ts.isJsxAttribute).find(a=>a.name.getText(source)==='className');
    return { ...target,file,text,cls,spread:node.attributes.properties.some(attr=>ts.isJsxSpreadAttribute(attr) && (!cls || attr.pos>cls.pos) && !spreadWithoutClass(attr)) };
  });
}

/** All of the files, or none of them. */
async function writeAll(files) {
  const written = [];
  try { for (const f of files) { await writeFile(f.file, f.after, 'utf8'); written.push(f); } } catch (error) {
    // Best effort rollback; do not overwrite if an external edit arrived.
    for (const f of written.reverse()) if (digest(await readFile(f.file, 'utf8')) === digest(f.after)) await writeFile(f.file, f.before, 'utf8');
    throw error;
  }
}

/** Only marked JSX elements in explicit project source directories may be changed. */
export function createSourceEditor({ root, sources = ['src'] }) {
  const rootPath = path.resolve(root);
  const undo = stores.get(rootPath) ?? new Map();
  stores.set(rootPath, undo);
  let running = false;
  return async request => {
    if (running) return { ok:false, message:'別の書き込みを処理しています。' };
    running = true;
    try {
      if (request.action === 'undo') {
        const record = undo.get(request.token);
        if (!record) throw new Error('取り消せる記録がありません。');
        const actualRoot = await realpath(rootPath);
        for (const f of record) if (await realpath(f.file) !== f.file || !safeWithin(actualRoot, f.file) || digest(await readFile(f.file,'utf8')) !== digest(f.after)) throw new Error('適用したあとにファイルが変わっているので、取り消しませんでした。');
        await writeAll(record.map(f => ({ file: f.file, before: f.after, after: f.before })));
        undo.delete(request.token);
        return { ok:true, message:'ソースへの変更を取り消しました。' };
      }
      const { action = 'apply', ids, presetId, side, stagger = false, staggerGroup, componentHosts = {}, confirmedShared = [], replaces = [], within = {} } = request;
      const removing = action==='remove';
      const preset = getPreset(presetId);
      const trigger = removing ? request.trigger : preset?.trigger;
      if (!['apply','remove'].includes(action) || !Object.hasOwn(triggers,trigger ?? '') || !Array.isArray(ids) || ids.length < 1 || ids.some(id => typeof id !== 'string' || !validId.test(id))) throw new Error('Invalid target or preset.');
      const requestedIds = new Set(ids);
      if (requestedIds.size !== ids.length) throw new Error('Invalid target or preset.');
      if (side !== undefined && (!preset?.side || !['top','right','bottom','left'].includes(side))) throw new Error('Invalid side.');
      // Only whole class names that Studio has shown, and never one of ours.
      if (!Array.isArray(replaces) || replaces.length > 8 || (removing && replaces.length) || replaces.some(name => typeof name !== 'string' || !/^[^\s"'`\\{}<>$]{1,100}$/.test(name) || isMotionClass(name))) throw new Error('Invalid class to replace.');
      const replaced = new Set();
      if (!within || typeof within !== 'object' || Object.entries(within).some(([id, places]) => !requestedIds.has(id) || !Array.isArray(places) || !places.length || places.some(place => !placesWithin.includes(place)))) throw new Error('Invalid place.');
      const outdated = places => c => { const read = readClass(c); return (places.includes(read.within) && belongsTo(trigger,read.name)) || (replaces.includes(c) && Boolean(replaced.add(c))); };
      if (stagger && (trigger!=='reveal' || removing)) throw new Error('Stagger requires a reveal preset.');
      if (staggerGroup && (trigger!=='reveal' || (!removing && !stagger) || typeof staggerGroup.id !== 'string' || !validId.test(staggerGroup.id) || typeof staggerGroup.reverse !== 'boolean')) throw new Error('Invalid stagger group.');
      const bindings = new Map(Object.entries(componentHosts));
      if ([...bindings].some(([id, host])=>!requestedIds.has(id) || typeof host !== 'string' || !validId.test(host))) throw new Error('Invalid component host.');
      if (!Array.isArray(confirmedShared) || confirmedShared.some(id=>!requestedIds.has(id))) throw new Error('Invalid shared component confirmation.');
      const lookup = new Set([...ids,...bindings.values()]);
      if (staggerGroup) lookup.add(staggerGroup.id);
      const resolvedRoot = await realpath(rootPath);
      const files = [...new Set((await Promise.all(sources.map(s=>walk(resolvedRoot,path.resolve(resolvedRoot,s))))).flat())];
      const matches = (await Promise.all(files.map(async f=>findTargets(resolvedRoot,f,await readFile(f,'utf8'),lookup)))).flat();
      const byId = new Map();
      for (const match of matches) {
        if (byId.has(match.id)) throw new Error(`${match.id} がソースの1か所に決まりません。ページを再読み込みしてください。`);
        byId.set(match.id, match);
      }
      const fileEdits = new Map();
      function getTarget(id) {
        const match = byId.get(id);
        if (!match) throw new Error(`${id} がソースの1か所に決まりません。ページを再読み込みしてください。`);
        return match;
      }
      function addEdits(match, additions, remove) {
        const group = fileEdits.get(match.file) ?? { file:match.file, before:match.text, edits:[], count:0 };
        group.edits.push(...editClasses(match,additions,remove));
        group.count++;
        fileEdits.set(match.file,group);
      }
      if (staggerGroup) {
        const parent = getTarget(staggerGroup.id);
        const child = ids.length === 1 && getTarget(ids[0]);
        // The repeated JSX is either the element itself or a component that returns it.
        const own = child && child.mapParent === parent.id && parent.file === child.file;
        const drawn = child && child.host?.root && child.host.component === parent.mapTag;
        if (!own && !drawn) throw new Error('同じリストの直下に並ぶ要素にだけ時間差を設定できます。');
        addEdits(parent,removing?[]:[staggerGroup.reverse?'anim-stagger-reverse':'anim-stagger'],c=>/^anim-stagger(?:-reverse)?$/.test(c));
      }
      ids.forEach((id,i)=>{
        const match = getTarget(id);
        if (match.component && !byId.get(bindings.get(id))?.host?.forwardsClass) throw new Error('このコンポーネントで className の受け渡しを確認できません。');
        if (match.host && !confirmedShared.includes(id)) throw new Error('共通コンポーネントの全使用箇所への適用を確認してください。');
        const places = Object.hasOwn(within,id) ? within[id] : [''];
        const additions = removing ? [] : places.map(place=>withinClass(place,motionClass(presetId)));
        if (stagger && !staggerGroup) additions.push(`anim-delay-${Math.min(i,7)}`);
        if (!removing && side) additions.push(`anim-from-${side}`);
        addEdits(match,additions,outdated(places));
      });
      const kept = replaces.filter(name => !replaced.has(name));
      if (kept.length) throw new Error(`${kept.join('、')}は、共通部品の中など別の場所に書かれているので消せませんでした。`);
      const record = [...fileEdits.values()].map(f=>{
        let after=f.before;
        for (const e of f.edits.sort((a,b)=>b.start-a.start)) after=after.slice(0,e.start)+e.value+after.slice(e.end);
        return { ...f, after };
      }).filter(f=>!removing || f.after!==f.before);
      if (!record.length) throw new Error('外せるモーションクラスがソースに見つかりません。');
      for (const f of record) if (await realpath(f.file) !== f.file || digest(await readFile(f.file,'utf8')) !== digest(f.before)) throw new Error('書き込む前にファイルが変わりました。もう一度試してください。');
      await writeAll(record);
      const token=randomUUID(); undo.set(token,record);
      while(undo.size>30) undo.delete(undo.keys().next().value);
      return { ok:true, token, message:removing ? 'モーションを外しました。' : `${ids.length}件の要素をソースに反映しました。`, changes: record.map(f=>({file:path.relative(rootPath,f.file),count:f.count})) };
    } catch(error) { return { ok:false, message:error instanceof Error ? error.message : String(error) }; }
    finally { running=false; }
  };
}
