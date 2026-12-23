import ts from 'typescript';
import { classMerger, markerValue } from './instrument.js';

export function editClasses(match, additions, remove) {
  const { cls, source, node, spread } = match;
  if (!cls && !additions.length) return [];
  if (spread) throw new Error(`クラスを安全に編集できません。JSX のスプレッドで className が上書きされる可能性があります。`);
  const replace = (part, value) => ({ start:part.getStart(source), end:part.getEnd(), value });
  const classes = text => text.trim().split(/\s+/).filter(c=>c && !remove(c));
  const join = (text, extra) => [...classes(text), ...extra].join(' ');
  if (!cls) {
    const at = node.tagName.getEnd();
    return [{ start:at, end:at, value:` className="${additions.join(' ')}"` }];
  }

  const init = cls.initializer;
  if (init && ts.isStringLiteral(init)) {
    const old = markerValue(cls);
    if (!additions.length && old.trim().split(/\s+/).every(word=>!remove(word))) return [];
    // Written by Studio, so it leaves with the last motion.
    if (old.trim() && !join(old, additions)) return [{ start:cls.getFullStart(), end:cls.getEnd(), value:'' }];
    const quote = init.getText(source)[0];
    return [replace(init, `${quote}${join(old, additions)}${quote}`)];
  }

  const editString = (part, extra) => {
    const text = join(part.text,extra);
    if (!extra.length && part.text.trim().split(/\s+/).every(word=>!remove(word))) return [];
    const quote = part.getText(source)[0];
    const safe = !/[\\\r\n\t]/.test(text) && !text.includes(quote) && (quote!=='`' || !text.includes('${'));
    return [replace(part,safe ? `${quote}${text}${quote}` : JSON.stringify(text))];
  };
  if (init && ts.isJsxExpression(init)) {
    let expression = init.expression;
    while (expression && ts.isParenthesizedExpression(expression)) expression = expression.expression;
    if (expression && (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression))) {
      return editString(expression, additions);
    }
    if (expression && classMerger(expression)) {
      const literals = expression.arguments.filter(arg=>ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg));
      if (literals.length) return literals.flatMap((arg,i)=>editString(arg,i===0 ? additions : []));
      if (!additions.length) return [];
      const at = expression.arguments.pos;
      return [{ start:at, end:at, value:JSON.stringify(additions.join(' '))+(expression.arguments.length ? ', ' : '') }];
    }
    if (expression && ts.isTemplateExpression(expression)) {
      const pieces = [expression.head,...expression.templateSpans.map(span=>span.literal)];
      return pieces.map((part,i)=>{
        const start = part.getStart(source)+1;
        const end = part.getEnd()-(i===pieces.length-1 ? 1 : 2);
        // A word joined to an interpolation can be part of a computed class.
        const fixed = source.text.slice(start,end).replace(/\S+/g,(word,offset,text)=>{
          const complete = (i===0 || offset>0) && (i===pieces.length-1 || offset+word.length<text.length);
          return complete && remove(word) ? '' : word;
        });
        return { start,end,value:i===0 && additions.length ? `${additions.join(' ')} ${fixed.trimStart()}` : fixed };
      });
    }
  }
  throw new Error('この className 式は安全に編集できません。');
}
