export function expandBraces(pattern: string): string[] {
  const result: string[] = [];
  const parts = splitByComma(pattern);

  if (parts.length <= 1) {
    return [pattern];
  }

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const inner = trimmed.slice(1, -1);
      const expanded = expandBracesInner(inner);
      for (const exp of expanded) {
        result.push(exp);
      }
    } else {
      result.push(trimmed);
    }
  }

  return result.length > 0 ? result : [pattern];
}

function expandBracesInner(pattern: string): string[] {
  const result: string[] = [];
  let depth = 0;
  let current = '';

  for (const ch of pattern) {
    if (ch === '{') {
      depth++;
      current += ch;
    } else if (ch === '}') {
      depth--;
      current += ch;
    } else if (ch === ',' && depth === 0) {
      const expanded = expandBraces(current.trim());
      result.push(...expanded);
      current = '';
    } else {
      current += ch;
    }
  }

  if (current) {
    const expanded = expandBraces(current.trim());
    result.push(...expanded);
  }

  return result;
}

function splitByComma(pattern: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';

  for (const ch of pattern) {
    if (ch === '{') {
      depth++;
      current += ch;
    } else if (ch === '}') {
      depth--;
      current += ch;
    } else if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }

  if (current) parts.push(current);
  return parts;
}
