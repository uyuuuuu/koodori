import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, realpath } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createSourceEditor } from '../packages/koodori/dev/server.js';
import { instrumentSource, enumerateTargets } from '../packages/koodori/dev/instrument.js';

async function fixture(t, original) {
  const parent = await realpath(os.tmpdir());
  const root = await mkdtemp(path.join(parent, 'koodori-test-'));
  const file = path.join(root,'src','app','page.tsx');
  await mkdir(path.dirname(file),{recursive:true}); await writeFile(file, original);
  t.after(async()=>{const resolved=await realpath(root);const rel=path.relative(parent,resolved);if(rel.startsWith('koodori-test-')&&!rel.includes(path.sep))await rm(resolved,{recursive:true,force:true});});
  return { root, file, edit:createSourceEditor({root}), read:()=>readFile(file,'utf8') };
}
test('preserves Tailwind classes, formatting and other trigger; guard undo', async t=>{
  const original='<button data-motion-id="cta" className="px-4 font-bold anim-press-pop anim-hover-tilt">Go</button>';
  const {edit,read}=await fixture(t,original);
  const r=await edit({action:'apply',ids:['cta'],presetId:'hover-lift'});
  assert.equal(r.ok,true,r.message);
  assert.equal(await read(),original.replace('anim-hover-tilt','anim-hover-lift'));
  assert.equal((await edit({action:'undo',token:r.token})).ok,true);
  assert.equal(await read(),original);
});
test('inserts class on selected node and stagger according to order',async t=>{
  const original='<><article data-motion-id="a"/><article className="card" data-motion-id="b"/></>';
  const {edit,read}=await fixture(t,original);
  const r=await edit({action:'apply',ids:['b','a'],presetId:'reveal-rise',stagger:true});
  assert.equal(r.ok,true,r.message);const contents=await read();
  assert.match(contents,/className="anim-reveal-rise anim-delay-1" data-motion-id="a"/);
  assert.match(contents,/className="card anim-reveal-rise anim-delay-0" data-motion-id="b"/);
});

test('a group of more than eight targets writes and undoes every class, including a label and select', async t => {
  const original = `<><label>Free only <input type="checkbox" /></label><select aria-label="Area" />${'<article />'.repeat(9)}</>`;
  const {root,file,edit,read}=await fixture(t,original);
  const targets=enumerateTargets(root,file,original);
  assert.equal(targets.length,12);
  const ids=targets.filter(target=>target.node.tagName.getText(target.source)!=='input').map(target=>target.id);
  const result=await edit({action:'apply',ids,presetId:'reveal-rise',stagger:true});
  assert.equal(result.ok,true,result.message);
  assert.equal(result.changes[0].count,11);
  const changed=await read();
  assert.match(changed,/<label className="anim-reveal-rise anim-delay-0">Free only <input type="checkbox"/);
  assert.match(changed,/<select className="anim-reveal-rise anim-delay-1"/);
  assert.equal(changed.match(/className="anim-reveal-rise /g).length,11);
  assert.equal((await edit({action:'undo',token:result.token})).ok,true);
  assert.equal(await read(),original);
});
test('refuses ambiguous marker, dynamic class, spread, unknown preset, and missing marker',async t=>{
  const original='<><button data-motion-id="a" className={value}/><button data-motion-id="b" {...props}/><p data-motion-id="c"/><p data-motion-id="c"/></>';
  const {edit,read}=await fixture(t,original);
  for(const ids of [['a'],['b'],['c'],['d'],['a','b']])assert.equal((await edit({ids,presetId:'hover-lift'})).ok,false);
  assert.equal((await edit({ids:['a'],presetId:'arbitrary'})).ok,false);assert.equal(await read(),original);
});
test('does not overwrite a subsequent manual edit when undoing',async t=>{
  const {edit,read,file}=await fixture(t,'<p data-motion-id="title"/>');
  const r=await edit({ids:['title'],presetId:'reveal-rise'});assert.equal(r.ok,true,r.message);
  const manual=(await read())+'\n// changed outside the editor';await writeFile(file,manual);
  assert.equal((await edit({action:'undo',token:r.token})).ok,false);assert.equal(await read(),manual);
});
test('refuses source directories escaping project root',async t=>{
  const {root}=await fixture(t,'<p data-motion-id="a"/>');
  const edit=createSourceEditor({root,sources:['..']});
  assert.equal((await edit({ids:['a'],presetId:'reveal-rise'})).ok,false);
});
test('preflight failure leaves all selected elements unchanged',async t=>{
  const original='<><p data-motion-id="a" className="text"/><p data-motion-id="b" className={value}/></>';
  const {edit,read}=await fixture(t,original);
  assert.equal((await edit({ids:['a','b'],presetId:'reveal-rise',stagger:true})).ok,false);
  assert.equal(await read(),original);
});
test('automatic IDs are development-time only, survive class edits, and map back to source',async t=>{
  const original='<><button className="px-4">Research</button><button className="py-2">News</button></>';
  const {root,file,edit,read}=await fixture(t,original);
  const [a,b]=enumerateTargets(root,file,original);
  assert.notEqual(a.id,b.id);assert.ok(a.automatic);
  assert.match(instrumentSource(root,file,original),new RegExp(`data-motion-id="${a.id}"`));
  assert.equal((await edit({ids:[a.id],presetId:'hover-lift'})).ok,true);
  const changed=await read();assert.match(changed,/px-4 anim-hover-lift/);assert.doesNotMatch(changed,/data-motion-id/);
  assert.deepEqual(enumerateTargets(root,file,changed).map(t=>t.id),[a.id,b.id]);
  assert.equal((await edit({ids:[b.id],presetId:'press-pop'})).ok,true);
  assert.match(await read(),/py-2 anim-press-pop/);
});

test('a repeated JSX site writes once and reverse stagger uses only its verified parent',async t=>{
  const original='<ul className="grid">{items.map(i => <li key={i.id} className="card">{i.label}</li>)}</ul>';
  const {root,file,edit,read}=await fixture(t,original);
  const [parent,child]=enumerateTargets(root,file,original);
  assert.equal(child.mapParent,parent.id);
  const hover = await edit({ids:[child.id],presetId:'hover-lift'});
  assert.equal(hover.ok,true,hover.message);
  assert.equal(await read(),original.replace('"card"','"card anim-hover-lift"'));
  assert.equal((await edit({action:'undo',token:hover.token})).ok,true);
  const result = await edit({ids:[child.id],presetId:'reveal-rise',stagger:true,staggerGroup:{id:parent.id,reverse:true}});
  assert.equal(result.ok,true,result.message);
  const staggered=original.replace('"grid"','"grid anim-stagger-reverse"').replace('"card"','"card anim-reveal-rise"');
  assert.equal(await read(),staggered);
  const removed=await edit({action:'remove',trigger:'reveal',ids:[child.id],staggerGroup:{id:parent.id,reverse:false}});
  assert.equal(removed.ok,true,removed.message);
  assert.equal(await read(),original);
  assert.equal((await edit({action:'undo',token:removed.token})).ok,true);
  assert.equal(await read(),staggered);
  assert.equal((await edit({action:'undo',token:result.token})).ok,true);
  assert.equal((await edit({ids:[child.id],presetId:'reveal-rise',stagger:true,staggerGroup:{id:child.id,reverse:false}})).ok,false);
  assert.equal(await read(),original);
});

test('taking off the only class also takes off the attribute that held it',async t=>{
  const original='<button data-motion-id="target" onClick={go}>予約</button>';
  const {edit,read}=await fixture(t,original);
  const added=await edit({ids:['target'],presetId:'hover-lift'});
  assert.equal(added.ok,true,added.message);
  const removed=await edit({action:'remove',ids:['target'],trigger:'hover'});
  assert.equal(removed.ok,true,removed.message);
  assert.equal(await read(),original);
});

test('remove strips only the selected trigger from an existing source and can be undone',async t=>{
  const original = "<button data-motion-id=\"target\" className={cn('p-4 anim-hover-lift anim-press-pop', condition && 'active')} />";
  const {edit,read}=await fixture(t,original);
  const result=await edit({action:'remove',ids:['target'],trigger:'hover'});
  assert.equal(result.ok,true,result.message);
  assert.equal(await read(),original.replace(' anim-hover-lift',''));
  assert.equal((await edit({action:'remove',ids:['target'],trigger:'hover'})).ok,false);
  assert.equal((await edit({action:'undo',token:result.token})).ok,true);
  assert.equal(await read(),original);
});

test('supported class expressions preserve dynamic parts and replace the static motion',async t=>{
  const original = "<><button className={cn('px-4', state && 'hot', 'anim-hover-tilt')} /><button className={clsx(state && 'hot')} /><button className={twMerge(`px-2`, state)} /><button className={`px-8 ${color} anim-hover-tilt ${size}`} /></>";
  const {root,file,edit,read}=await fixture(t,original);
  const ids=enumerateTargets(root,file,original).map(target=>target.id);
  const result=await edit({ids,presetId:'hover-lift'});
  assert.equal(result.ok,true,result.message);
  const changed=await read();
  assert.match(changed,/cn\('px-4 anim-hover-lift', state && 'hot', ''\)/);
  assert.match(changed,/clsx\("anim-hover-lift", state && 'hot'\)/);
  assert.match(changed,/twMerge\(`px-2 anim-hover-lift`, state\)/);
  assert.match(changed,/`anim-hover-lift px-8 \$\{color\}\s+\$\{size\}`/);
  assert.doesNotMatch(changed,/anim-hover-tilt/);
  assert.equal((await edit({action:'undo',token:result.token})).ok,true);
  assert.equal(await read(),original);
});

test('a forwarded class edits the caller and a shared host requires confirmation',async t=>{
  const original = '<><Btn>Selectable</Btn><Fixed /></>';
  const btn = 'export function Btn({ className, children }) { return <button className={className}>{children}</button>; }';
  const fixed = 'export const Fixed = () => <button className="base">Shared</button>;';
  const {root,file,read}=await fixture(t,original);
  const folder=path.join(root,'src','components');
  await mkdir(folder);
  const btnFile=path.join(folder,'Btn.tsx'), fixedFile=path.join(folder,'Fixed.tsx');
  await writeFile(btnFile,btn);
  await writeFile(fixedFile,fixed);
  const [call]=enumerateTargets(root,file,original);
  const [forwarded]=enumerateTargets(root,btnFile,btn);
  const [shared]=enumerateTargets(root,fixedFile,fixed);
  assert.equal(forwarded.host.forwardsClass,true);
  assert.match(instrumentSource(root,btnFile,btn),/"data-motion-id":__koodori_.*<button data-motion-id=\{__koodori_/);
  const edit=createSourceEditor({root,sources:['src']});
  assert.equal((await edit({ids:[call.id],presetId:'hover-lift'})).ok,false);
  const result=await edit({ids:[call.id],presetId:'hover-lift',componentHosts:{[call.id]:forwarded.id}});
  assert.equal(result.ok,true,result.message);
  assert.equal(await read(),original.replace('<Btn>', '<Btn className="anim-hover-lift">'));
  assert.equal(await readFile(btnFile,'utf8'),btn);
  assert.equal((await edit({action:'undo',token:result.token})).ok,true);
  assert.equal(await read(),original);
  assert.equal((await edit({ids:[shared.id],presetId:'press-pop'})).ok,false);
  const fallback=await edit({ids:[shared.id],presetId:'press-pop',confirmedShared:[shared.id]});
  assert.equal(fallback.ok,true,fallback.message);
  assert.equal(await readFile(fixedFile,'utf8'),fixed.replace('"base"','"base anim-press-pop"'));
  assert.equal((await edit({action:'undo',token:fallback.token})).ok,true);
  assert.equal(await readFile(fixedFile,'utf8'),fixed);
});

test('a layer gets its side with its motion, and both are replaced and removed together',async t=>{
  const original='<dialog data-motion-id="drawer" className="h-dvh anim-press-pop" />';
  const {edit,read}=await fixture(t,original);
  assert.equal((await edit({ids:['drawer'],presetId:'open-slide',side:'right'})).ok,true);
  assert.equal(await read(),original.replace('anim-press-pop','anim-press-pop anim-open-slide anim-from-right'));
  assert.equal((await edit({ids:['drawer'],presetId:'open-fade'})).ok,true);
  assert.equal(await read(),original.replace('anim-press-pop','anim-press-pop anim-open-fade'));
  assert.equal((await edit({action:'remove',ids:['drawer'],trigger:'open'})).ok,true);
  assert.equal(await read(),original);
  for(const request of [{presetId:'open-slide',side:'up'},{presetId:'hover-lift',side:'top'},{action:'remove',trigger:'constructor'}]) assert.equal((await edit({ids:['drawer'],...request})).ok,false);
  assert.equal(await read(),original);
});

test('a spread that cannot hold className is safe to edit',async t=>{
  const original='function Field({ className, ...props }) { return <div className={className}><input className="border" {...props} /></div>; }\nfunction Risky({ ...props }) { return <div><input className="border" {...props} /></div>; }';
  const {root,file,edit,read}=await fixture(t,original);
  const [safe,risky]=enumerateTargets(root,file,original).filter(target=>target.node.tagName.getText(target.source)==='input');
  assert.equal((await edit({ids:[risky.id],presetId:'notify-shake',confirmedShared:[risky.id]})).ok,false);
  assert.equal((await edit({ids:[safe.id],presetId:'notify-shake',confirmedShared:[safe.id]})).ok,true);
  assert.equal(await read(),original.replace('"border"','"border anim-notify-shake"'));
});

test('elements with a role or a state are marked, and plain wrappers are not',async t=>{
  const original='<><div role="tablist"/><div popover="auto"/><span data-motion-type="badge"/><dialog/><details/><div/><span/></>';
  const {root,file}=await fixture(t,original);
  assert.deepEqual(enumerateTargets(root,file,original).map(target=>target.node.tagName.getText(target.source)),['div','div','span','dialog','details']);
  const picture='<div><img/><p>x</p></div>';
  assert.deepEqual(enumerateTargets(root,file,picture).map(target=>[target.node.tagName.getText(target.source),target.group]),[['div',true],['img',false],['p',false]]);
  const blocks='<dl><h2>t</h2>{rows.map(row => <div><dt/><dd/></div>)}<div><i/></div><button role="switch"><span><span/></span>text</button></dl>';
  assert.deepEqual(enumerateTargets(root,file,blocks).map(target=>[target.node.tagName.getText(target.source),target.group,target.part]),[['dl',true,false],['h2',false,false],['div',true,false],['button',false,false],['span',false,true]]);
});

test('a component can return a fragment, and a list of components can be staggered',async t=>{
  const original='<div className="grid">{items.map(item => <Card key={item} />)}</div>';
  const {root,file,read}=await fixture(t,original);
  const folder=path.join(root,'src','components'); await mkdir(folder);
  const cardFile=path.join(folder,'Card.tsx'), card='export function Card() { return <><article className="card" /><span role="tooltip" /></>; }';
  await writeFile(cardFile,card);
  const [list]=enumerateTargets(root,file,original), [article]=enumerateTargets(root,cardFile,card);
  assert.equal(article.host.root,true);
  const edit=createSourceEditor({root});
  const result=await edit({ids:[article.id],presetId:'reveal-rise',stagger:true,confirmedShared:[article.id],staggerGroup:{id:list.id,reverse:false}});
  assert.equal(result.ok,true,result.message);
  assert.match(await read(),/"grid anim-stagger"/);
  assert.match(await readFile(cardFile,'utf8'),/"card anim-reveal-rise"/);
});

test('replacing takes off only the classes that were named, and undo brings them back',async t=>{
  const original='<><a data-motion-id="a" className="px-4 hover:-translate-y-1 hover:underline">A</a><Card data-motion-id="b" /></>';
  const {edit,read}=await fixture(t,original);
  const done=await edit({ids:['a'],presetId:'hover-lift',replaces:['hover:-translate-y-1']});
  assert.equal(done.ok,true,done.message);
  assert.equal(await read(),original.replace('hover:-translate-y-1 hover:underline','hover:underline anim-hover-lift'));
  assert.equal((await edit({action:'undo',token:done.token})).ok,true);
  assert.equal(await read(),original);
  // Written somewhere else, so nothing is changed at all.
  assert.match((await edit({ids:['a'],presetId:'hover-lift',replaces:['hover:scale-105']})).message,/hover:scale-105/);
  for (const replaces of ['x',['a b'],['anim-press-pop'],['"'],[1]]) assert.equal((await edit({ids:['a'],presetId:'hover-lift',replaces})).ok,false);
  assert.equal((await edit({action:'remove',ids:['a'],trigger:'hover',replaces:['px-4']})).ok,false);
  assert.equal(await read(),original);
});

test('a part of a shared component is written where the component is used',async t=>{
  const original='export default function Page() { return <><Toggle>Free</Toggle><Toggle className="wide *:first:anim-hover-tilt">News</Toggle><Tabs /></>; }';
  const parts=`export const Toggle = ({ className, children }) => <button role="switch" aria-checked="false" className={cn('base', className)}><span className="track"><span /></span>{children}</button>;
export const Tabs = ({ className }) => <div role="radiogroup" className={cn('row', className)}>{names.map(name => <button key={name} role="radio">{name}</button>)}</div>;
export const Closed = () => <div role="group"><button>Fixed</button></div>;`;
  const {root,file,edit,read}=await fixture(t,original);
  const partsFile=path.join(root,'src','parts.tsx');
  await writeFile(partsFile,parts);
  const calls=enumerateTargets(root,file,original), inner=enumerateTargets(root,partsFile,parts);
  const [toggle,track,row,item,,fixed]=inner;
  assert.deepEqual([track.inside,item.inside,fixed.inside,toggle.inside],['one','each',undefined,undefined]);
  const marked=instrumentSource(root,partsFile,parts);
  assert.match(marked,/<span [^>]*data-koodori-control-part="" data-koodori-inside="one"/);
  assert.match(marked,/<button [^>]*data-koodori-inside="each"/);

  const [free,news,tabs]=calls;
  const send=(call,host,request)=>edit({ids:[call.id],componentHosts:{[call.id]:host.id},...request});
  const one=await send(free,toggle,{presetId:'hover-grow',within:{[free.id]:['first']}});
  assert.equal(one.ok,true,one.message);
  assert.match(await read(),/<Toggle className="\*:first:anim-hover-grow">Free/);
  assert.equal(await readFile(partsFile,'utf8'),parts);
  assert.equal((await send(news,toggle,{presetId:'hover-lift',within:{[news.id]:['first']}})).ok,true);
  assert.match(await read(),/className="wide \*:first:anim-hover-lift">News/);
  // A motion of the whole and a motion of its part are two things.
  assert.equal((await send(news,toggle,{presetId:'hover-tilt'})).ok,true);
  assert.match(await read(),/className="wide \*:first:anim-hover-lift anim-hover-tilt">News/);
  assert.equal((await send(news,toggle,{action:'remove',trigger:'hover',within:{[news.id]:['','first']}})).ok,true);
  assert.match(await read(),/className="wide">News/);
  assert.equal((await send(tabs,row,{presetId:'press-squish',within:{[tabs.id]:['each']}})).ok,true);
  assert.match(await read(),/<Tabs className="\*:anim-press-squish" \/>/);
  for (const within of [{[tabs.id]:['nth(2)']},{[tabs.id]:[]},{other:['first']},{[tabs.id]:'first'}]) assert.equal((await send(tabs,row,{presetId:'hover-lift',within})).ok,false);
});
