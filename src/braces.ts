export function expandBraces(pattern: string): string[] {
  const result: string[] = [];
  let depth = 0;
  let current = '';
  let hasBrace = false;

  for (const ch of pattern) {
    if (ch === '{') {
      if (depth === 0) hasBrace = true;
      depth++;
      current += ch;
    } else if (ch === '}') {
      depth--;
      current += ch;
    } else if (ch === ',' && depth === 0) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) result.push(current);

  if (!hasBrace) return [pattern];

  const expanded: string[] = [];
  for (const part of result) {
    if (part.startsWith('{') && part.endsWith('}')) {
      const inner = part.slice(1, -1);
      const alts = splitAlternatives(inner);
      for (const alt of alts) {
        const subExpanded = expandBraces(alt);
        expanded.push(...subExpanded);
      }
    } else {
      expanded.push(part);
    }
  }

  return expanded.length > 0 ? expanded : [pattern];
}

function splitAlternatives(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of s) {
    if (ch === '{') { depth++; current += ch; }
    else if (ch === '}') { depth--; current += ch; }
    else if (ch === '|' && depth === 0) { parts.push(current); current = ''; }
    else { current += ch; }
  }
  if (current) parts.push(current);
  return parts;
}
