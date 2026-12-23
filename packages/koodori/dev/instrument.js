import { createHash } from 'node:crypto';
import path from 'node:path';
import ts from 'typescript';

const eligible = /^(a|button|input|label|select|textarea|summary|h[1-4]|p|blockquote|img|figure|article|li|dialog|details|output)$/;
// A role or a state makes any element something a motion can belong to.
const meaningful = /^(role|popover|popoverTarget|data-state|data-motion-type|aria-(?:pressed|checked|selected|current|invalid))$/;
const listParent = /^(div|ul|ol|dl|section|main|nav|aside|article)$/;
const componentName = /^[A-Z][\w$]*(?:\.[\w$]+)*$/;
const unwrap = node => {
  while (node && ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
};

const isPicture = node => (ts.isJsxSelfClosingElement(node) ? node : ts.isJsxElement(node) ? node.openingElement : undefined)?.tagName.getText() === 'img';
function mappedChild(element) {
  if (!ts.isJsxElement(element)) return;
  const children = element.children.filter(child => !ts.isJsxText(child) || child.getText().trim());
  if (children.length !== 1 || !ts.isJsxExpression(children[0])) return;
  const call = unwrap(children[0].expression);
  if (!call || !ts.isCallExpression(call) || !ts.isPropertyAccessExpression(call.expression) || call.expression.name.text !== 'map') return;
  const callback = call.arguments[0];
  if (!callback || !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))) return;
  let body = callback.body;
  if (ts.isBlock(body)) {
    const [only] = body.statements;
    if (body.statements.length !== 1 || !ts.isReturnStatement(only)) return;
    body = only.expression;
  }
  const child = unwrap(body);
  return child && (ts.isJsxElement(child) ? child.openingElement : ts.isJsxSelfClosingElement(child) ? child : undefined);
}

/** What holds two things or more is a block of the page, whatever its tag is. One alone is only being placed. */
const block = /^(div|ul|ol|dl|form|fieldset|header|footer)$/;
const childrenOf = element => ts.isJsxElement(element) ? element.children.filter(child => ts.isJsxText(child) ? child.getText().trim() : !ts.isJsxExpression(child) || child.expression) : [];
/** The drawn part of a switch: it stands beside the words and has none itself. */
function isDrawnPart(element) {
  const parent = element.parent;
  if (!ts.isJsxElement(parent) || !/^(span|div)$/.test((element.openingElement ?? element).tagName.getText())) return false;
  const role = parent.openingElement.attributes.properties.find(attr => ts.isJsxAttribute(attr) && attr.name.getText() === 'role');
  if (!/^(switch|checkbox|radio)$/.test(markerValue(role) ?? '')) return false;
  const silent = node => childrenOf(node).every(child => (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) && silent(child));
  return silent(element) && childrenOf(parent).length > 1;
}

/** `{ className, ...rest }` takes className out, so spreading `rest` cannot replace it. */
export function spreadWithoutClass(attribute) {
  const name = ts.isIdentifier(attribute.expression) && attribute.expression.text;
  for (let fn = attribute.parent; name && fn && !ts.isSourceFile(fn); fn = fn.parent) {
    if (!(ts.isFunctionDeclaration(fn) || ts.isFunctionExpression(fn) || ts.isArrowFunction(fn))) continue;
    for (const { name: pattern } of fn.parameters) {
      if (!ts.isObjectBindingPattern(pattern) || !pattern.elements.some(item => item.dotDotDotToken && item.name.getText() === name)) continue;
      return pattern.elements.some(item => !item.dotDotDotToken && (item.propertyName ?? item.name).getText() === 'className');
    }
  }
  return false;
}

export function classMerger(node) {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && /^(cn|clsx|twMerge)$/.test(node.expression.text);
}

function componentHost(node, relative, attrs) {
  let element = node === node.parent.openingElement ? node.parent : node;
  // A component can return its main element next to a tooltip or a menu.
  while (ts.isParenthesizedExpression(element.parent) || ts.isJsxFragment(element.parent)) element = element.parent;
  const parent = element.parent;
  const direct = ts.isReturnStatement(parent) && ts.isBlock(parent.parent) ? parent.parent.parent : parent;
  let fn = direct;
  let name;
  while (fn && !ts.isSourceFile(fn)) {
    if (ts.isFunctionDeclaration(fn) || ts.isFunctionExpression(fn) || ts.isArrowFunction(fn)) {
      const binding = fn.name ?? (ts.isVariableDeclaration(fn.parent) ? fn.parent.name : undefined);
      if (binding && ts.isIdentifier(binding) && componentName.test(binding.text)) { name=binding; break; }
    }
    fn=fn.parent;
  }
  if (!name) return;
  if (/[\\/](?:page|layout|template|loading|not-found|error|default)\.[jt]sx$/.test(relative) && (fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword) || /^(Page|Layout|Template|Loading|NotFound|Error|Default)$/.test(name.text))) return;
  const root = fn===direct && (fn.body===element || fn.body===parent.parent);
  const info = { component:name.text, root };
  if (!root) return { ...info, forwardsClass:false };

  const props = fn.parameters[0]?.name;
  const lastSpread = node.attributes.properties.filter(ts.isJsxSpreadAttribute).at(-1);
  const cls = attrs.find(a=>a.name.getText()==='className');
  const marker = attrs.find(a=>a.name.getText()==='data-motion-id');
  if (!props) return { ...info, forwardsClass:false };
  const spread = lastSpread && ts.isIdentifier(lastSpread.expression) ? lastSpread.expression.text : undefined;
  const spreadWins = !cls || cls.pos < lastSpread?.pos;
  const rest = ts.isObjectBindingPattern(props) && props.elements.find(e=>e.dotDotDotToken && ts.isIdentifier(e.name) && e.name.text===spread);
  const binding = ts.isObjectBindingPattern(props) && props.elements.find(e=>!e.dotDotDotToken && (e.propertyName ?? e.name).getText()==='className' && ts.isIdentifier(e.name));
  const markerBinding = ts.isObjectBindingPattern(props) && props.elements.find(e=>!e.dotDotDotToken && (e.propertyName ?? e.name).getText().replace(/^['"]|['"]$/g,'')==='data-motion-id');
  const fullProps = ts.isIdentifier(props) && props.text===spread;
  const forwardsId = (fullProps || (rest && !markerBinding)) && (!marker || marker.pos < lastSpread.pos);
  if (spreadWins && (fullProps || (rest && !binding))) return { ...info, forwardsClass:Boolean(forwardsId) };
  const expression = cls?.initializer && ts.isJsxExpression(cls.initializer) && unwrap(cls.initializer.expression);
  const isBinding = arg => (binding && ts.isIdentifier(arg) && arg.text===binding.name.text) || (ts.isIdentifier(props) && ts.isPropertyAccessExpression(arg) && ts.isIdentifier(arg.expression) && arg.expression.text===props.text && arg.name.text==='className');
  const forwardsClass = Boolean(expression && (!lastSpread || cls.pos > lastSpread.pos || fullProps || rest) && (isBinding(expression) || (classMerger(expression) && expression.arguments.some(isBinding)) || (ts.isTemplateExpression(expression) && expression.templateSpans.some(span=>isBinding(span.expression)))));
  if (!forwardsClass || forwardsId) return { ...info, forwardsClass };
  if (marker || markerBinding) return { ...info, forwardsClass:false };
  return { ...info, forwardsClass:true, bridge:props };
}
export function markerValue(attr) {
  const init = attr?.initializer;
  if (!init) return undefined;
  if (ts.isStringLiteral(init)) return init.text;
  if (ts.isJsxExpression(init) && init.expression && (ts.isStringLiteral(init.expression) || ts.isNoSubstitutionTemplateLiteral(init.expression))) return init.expression.text;
  return undefined;
}

/** Class-only edits do not change IDs. Other structural edits deliberately require a new selection. */
export function enumerateTargets(root, file, text) {
  const source = ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const relative = path.relative(root,file).split(path.sep).join('/');
  const targets=[];
  const groups = new Map();
  let ordinal=0;
  function visit(node) {
    if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)){
      ordinal++;
      const tag=node.tagName.getText(source);
      const attrs=node.attributes.properties.filter(ts.isJsxAttribute);
      const marker=attrs.find(a=>a.name.getText(source)==='data-motion-id');
      const explicit=markerValue(marker);
      const component = componentName.test(tag) && !/(?:^|\.)Fragment$/.test(tag);
      const child = listParent.test(tag) && node === node.parent.openingElement && mappedChild(node.parent);
      const target = eligible.test(tag) || (/^[a-z]/.test(tag) && attrs.some(attr=>meaningful.test(attr.name.getText(source))));
      // Some motions move a picture inside its frame, so the frame has to be writable.
      const frame = /^[a-z]/.test(tag) && node === node.parent.openingElement && node.parent.children.some(isPicture);
      const element = node === node.parent.openingElement ? node.parent : node;
      const holds = block.test(tag) && childrenOf(element).length > 1;
      const part = isDrawnPart(element);
      const group = (child || frame || holds || /^(main|section|nav|aside)$/.test(tag)) && !target && !explicit && !groups.has(node);
      const host = target ? componentHost(node,relative,attrs) : undefined;
      if (child) groups.set(child,node);
      if(explicit)targets.push({source,node,id:explicit,automatic:false,component,group:false,host});
      else if(!marker&&(target||component||group||part||groups.has(node))){
        const signature=attrs.filter(a=>a.name.getText(source)!=='className').map(a=>a.getText(source)).join('|');
        // Text content differentiates sibling buttons with matching tag/attributes.
        const content=ts.isJsxElement(node.parent)?node.parent.children.map(c=>ts.isJsxText(c)?c.getText(source).trim():'').join('|'):'';
        const key=createHash('sha256').update(`${relative}|${ordinal}|${tag}|${signature}|${content}`).digest('hex').slice(0,24);
        targets.push({source,node,id:`koodori-auto:${key}`,automatic:true,component,group,part,host});
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
  const byNode = new Map(targets.map(target=>[target.node,target]));
  for (const target of targets) {
    const parent = byNode.get(groups.get(target.node));
    if (!parent) continue;
    target.mapParent = parent.id;
    parent.mapTag = target.node.tagName.getText(source);
  }
  for (const target of targets) if (!target.component && !target.host?.root) target.inside = insideOf(target, byNode);
  return targets;
}
/** An element that a component draws right inside its own box. Whoever uses the component can reach it with `*:`. */
function insideOf(target, byNode) {
  let parent = target.node.parent;
  if (ts.isJsxElement(parent)) parent = parent.parent;
  let called = false;
  for (; parent && !ts.isJsxElement(parent); parent = parent.parent) {
    if (ts.isJsxAttribute(parent) || ts.isSourceFile(parent)) return;
    called ||= ts.isCallExpression(parent) || ts.isFunctionLike(parent);
  }
  const box = parent && byNode.get(parent.openingElement);
  if (!box?.host?.root || !box.host.forwardsClass) return;
  if (!called) return 'one';
  return target.mapParent === box.id ? 'each' : undefined;
}
export function instrumentSource(root,file,text) {
  const targets=enumerateTargets(root,file,text);
  const insertions=[];
  for(const t of targets){
    const at=t.node.tagName.getEnd();
    let marker = t.automatic ? ` data-motion-id="${t.id}"` : '';
    const props = t.host?.bridge;
    if (props) {
      let id = `${props.getText()}["data-motion-id"]`;
      if (ts.isObjectBindingPattern(props)) {
        id=`__koodori_${t.id.split(':').at(-1)}`;
        insertions.push({ at:props.getStart()+1, value:`"data-motion-id":${id}, ` });
      }
      marker=` data-motion-id={${id} ?? "${t.id}"}`;
    }
    const metadata = `${t.group ? ' data-koodori-stagger-parent=""' : ''}${t.part ? ' data-koodori-control-part=""' : ''}${t.inside ? ` data-koodori-inside="${t.inside}"` : ''}${t.host ? ` data-koodori-component-host={${JSON.stringify(t.id)}}${t.host.forwardsClass ? ' data-koodori-forwards-class=""' : ''}` : ''}`;
    if (marker || metadata) insertions.push({ at,value:marker+metadata });
  }
  let result=text;
  for (const {at,value} of insertions.sort((a,b)=>b.at-a.at)) result=result.slice(0,at)+value+result.slice(at);
  return result;
}
