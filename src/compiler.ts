import type { Options, MatchResult } from './types.js';

interface CompiledPattern {
  (path: string): boolean;
  test(path: string): MatchResult;
}

export function compile(pattern: string, opts: Options): CompiledPattern {
  const dot = opts.dot ?? false;
  const nocase = opts.nocase ?? false;
  const noext = opts.noext ?? false;
  const noglobstar = opts.noglobstar ?? false;
  const matchBase = opts.matchBase ?? false;

  const negated = !opts.nonegate && pattern.startsWith('!');
  const cleanPattern = negated ? pattern.slice(1) : pattern;

  const normPattern = cleanPattern.replace(/\/+/g, '/');

  if (normPattern === '/') {
    const compiled: CompiledPattern = ((path: string) => {
      const result = compiled.test(path);
      return result.matched;
    }) as CompiledPattern;
    compiled.test = (path: string): MatchResult => {
      const matched = path === '/';
      return negated ? { matched: !matched, index: matched ? -1 : 0 } : { matched, index: matched ? 0 : -1 };
    };
    return compiled;
  }

  const segs = normPattern.split('/');
  const segMatchers = segs.map((seg) => compileSegment(seg, dot, noext, nocase));
  const hasDoubleStar = segs.includes('**');
  const star = segs.some((s) => s.includes('*') && s !== '**');
  const doubleStarEnd = hasDoubleStar && segs[segs.length - 1] === '**';

  if (hasDoubleStar) {
    return compileDoubleStar(segs, segMatchers, doubleStarEnd, dot, nocase, matchBase, negated);
  }

  if (!star) {
    return compileLiteral(segs, segMatchers, dot, matchBase, negated);
  }

  if (star && segs.length === 1) {
    return compileSingleStar(segs[0]!, segMatchers[0]!, dot, nocase, negated);
  }

  return compileMultiSegment(segs, segMatchers, dot, matchBase, negated);
}

function compileLiteral(
  segs: string[],
  matchers: ((s: string) => boolean)[],
  dot: boolean,
  matchBase: boolean,
  negated: boolean,
): CompiledPattern {
  const compiled: CompiledPattern = ((path: string) => {
    const result = compiled.test(path);
    return negated ? !result.matched : result.matched;
  }) as CompiledPattern;

  compiled.test = (path: string): MatchResult => {
    const segments = path.split('/');
    const segCount = segments.length;
    const patternLen = segs.length;

    if (matchBase && segCount === 1 && patternLen === 1) {
      const match = matchers[0]!(segments[0]!);
      return negated ? { matched: !match, index: match ? -1 : 0 } : { matched: match, index: match ? 0 : -1 };
    }

    if (segCount !== patternLen) {
      return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
    }

    for (let i = 0; i < patternLen; i++) {
      if (!matchers[i]!(segments[i]!)) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }
    }

    return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
  };

  return compiled;
}

function compileSingleStar(
  seg: string,
  matcher: (s: string) => boolean,
  dot: boolean,
  nocase: boolean,
  negated: boolean,
): CompiledPattern {
  const starIdx = seg.indexOf('*');
  const prefix = seg.substring(0, starIdx);
  const suffix = seg.substring(starIdx + 1);
  const prefixLen = prefix.length;
  const suffixLen = suffix.length;

  const hasPrefix = prefixLen > 0;
  const hasSuffix = suffixLen > 0;

  if (hasPrefix && hasSuffix && !dot) {
    const useLower = nocase;
    const pfx = useLower ? prefix.toLowerCase() : prefix;
    const sfx = useLower ? suffix.toLowerCase() : suffix;

    const compiled: CompiledPattern = ((path: string) => {
      const result = compiled.test(path);
      return result.matched;
    }) as CompiledPattern;

    compiled.test = (path: string): MatchResult => {
      const len = path.length;
      const lastSlash = path.lastIndexOf('/');
      const filename = lastSlash === -1 ? path : path.substring(lastSlash + 1);
      const fnameLen = filename.length;

      if (fnameLen === 0) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }

      if (!dot && filename[0] === '.') {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }

      if (fnameLen < prefixLen + suffixLen) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }

      const fname = useLower ? filename.toLowerCase() : filename;
      if (hasPrefix && fname.substring(0, prefixLen) !== pfx) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }
      if (hasSuffix && fname.substring(fnameLen - suffixLen) !== sfx) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }

      const matchIdx = lastSlash === -1 ? 0 : lastSlash + 1;
      return negated ? { matched: false, index: -1 } : { matched: true, index: matchIdx };
    };

    return compiled;
  }

  const compiled: CompiledPattern = ((path: string) => {
    const result = compiled.test(path);
    return result.matched;
  }) as CompiledPattern;

  compiled.test = (path: string): MatchResult => {
    const segments = path.split('/');
    const segCount = segments.length;

    for (let i = 0; i < segCount; i++) {
      if (!dot && segments[i]!.startsWith('.') && !seg.startsWith('.')) continue;
      if (matcher(segments[i]!)) {
        return negated ? { matched: false, index: -1 } : { matched: true, index: i };
      }
    }

    return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
  };

  return compiled;
}

function compileMultiSegment(
  segs: string[],
  matchers: ((s: string) => boolean)[],
  dot: boolean,
  matchBase: boolean,
  negated: boolean,
): CompiledPattern {
  const compiled: CompiledPattern = ((path: string) => {
    const result = compiled.test(path);
    return negated ? !result.matched : result.matched;
  }) as CompiledPattern;

  compiled.test = (path: string): MatchResult => {
    const segments = path.split('/');
    const segCount = segments.length;
    const patternLen = segs.length;

    if (matchBase && segCount === 1) {
      const lastMatcher = matchers[patternLen - 1]!;
      const lastSeg = segments[0]!;
      if (lastMatcher(lastSeg)) {
        const prevSegs = segs.slice(0, patternLen - 1);
        const prevMatchers = matchers.slice(0, patternLen - 1);
        if (prevSegs.length === 0) {
          return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
        }
      }
    }

    if (segCount < patternLen) {
      return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
    }

    if (segCount > patternLen && !segs.includes('**')) {
      return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
    }

    for (let pi = 0; pi < patternLen; pi++) {
      const seg = segs[pi]!;
      const segMatch = matchers[pi]!;

      if (seg === '**') {
        if (pi === patternLen - 1) {
          return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
        }
        const restLen = patternLen - pi - 1;
        for (let si = pi; si <= segCount - restLen; si++) {
          let allMatch = true;
          for (let rpi = 0; rpi < restLen; rpi++) {
            if (!matchers[pi + 1 + rpi]!(segments[si + rpi]!)) {
              allMatch = false;
              break;
            }
          }
          if (allMatch) {
            return negated ? { matched: false, index: -1 } : { matched: true, index: si };
          }
        }
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }

      if (pi >= segCount) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }

      if (!dot && segments[pi]!.startsWith('.') && !seg.startsWith('.')) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }

      if (!segMatch(segments[pi]!)) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }
    }

    return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
  };

  return compiled;
}

function compileDoubleStar(
  segs: string[],
  matchers: ((s: string) => boolean)[],
  doubleStarEnd: boolean,
  dot: boolean,
  nocase: boolean,
  matchBase: boolean,
  negated: boolean,
): CompiledPattern {
  const compiled: CompiledPattern = ((path: string) => {
    const result = compiled.test(path);
    return result.matched;
  }) as CompiledPattern;

  compiled.test = (path: string): MatchResult => {
    const segments = path.split('/');
    const segCount = segments.length;
    const patternLen = segs.length;

    if (patternLen === 1 && segs[0] === '**') {
      if (!dot && segments.some((s) => s.startsWith('.'))) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }
      return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
    }

    if (doubleStarEnd) {
      const fixedCount = patternLen - 1;
      if (segCount < fixedCount) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }
      for (let pi = 0; pi < fixedCount; pi++) {
        if (segs[pi] === '**') continue;
        if (!dot && segments[pi]!.startsWith('.') && !segs[pi]!.startsWith('.')) {
          return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
        }
        if (!matchers[pi]!(segments[pi]!)) {
          return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
        }
      }
      return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
    }

    const nonStarSegs: Array<{ pi: number; matcher: (s: string) => boolean }> = [];
    for (let i = 0; i < segs.length; i++) {
      if (segs[i] !== '**') {
        nonStarSegs.push({ pi: i, matcher: matchers[i]! });
      }
    }

    if (nonStarSegs.length === 0) {
      return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
    }

    for (const { pi, matcher } of nonStarSegs) {
      let found = false;
      for (let si = 0; si < segCount; si++) {
        if (!dot && segments[si]!.startsWith('.') && !segs[pi]!.startsWith('.')) continue;
        if (matcher(segments[si]!)) {
          found = true;
          break;
        }
      }
      if (!found) {
        return negated ? { matched: true, index: -1 } : { matched: false, index: -1 };
      }
    }

    return negated ? { matched: false, index: -1 } : { matched: true, index: 0 };
  };

  return compiled;
}

function compileSegment(
  seg: string,
  dot: boolean,
  noext: boolean,
  nocase: boolean,
): (s: string) => boolean {
  const len = seg.length;

  if (len === 0) return (s: string) => s === '';

  if (!noext && isExtglob(seg)) {
    return compileExtglob(seg, dot);
  }

  if (!seg.includes('*') && !seg.includes('?')) {
    if (nocase) {
      const lower = seg.toLowerCase();
      const upper = seg.toUpperCase();
      return (s: string) => {
        if (s.length !== len) return false;
        for (let i = 0; i < len; i++) {
          const c = s.charCodeAt(i);
          const lo = lower.charCodeAt(i);
          const hi = upper.charCodeAt(i);
          if (c !== lo && c !== hi) return false;
        }
        return true;
      };
    }
    return (s: string) => s === seg;
  }

  return compileGlobSegment(seg, dot, nocase);
}

function isExtglob(seg: string): boolean {
  return /^[+?!@*]\(/.test(seg) || /^[+?!@*]\{/.test(seg);
}

function compileExtglob(seg: string, dot: boolean): (s: string) => boolean {
  const match = /^([+?!@*])\((.+)\)/.exec(seg);
  if (!match) {
    const match2 = /^([+?!@*])(.+)/.exec(seg);
    if (match2) {
      return compileExtglobOp(match2[1]!, match2[2]!, dot, seg);
    }
    return compileGlobSegment(seg, dot, false);
  }

  return compileExtglobOp(match[1]!, match[2]!, dot, seg);
}

function compileExtglobOp(op: string, inner: string, dot: boolean, originalSeg?: string): (s: string) => boolean {
  const alts = splitByPipe(inner);
  const altMatchers = alts.map((a) => compileSegment(a, dot, true, false));

  switch (op) {
    case '+':
      return (s: string) => {
        for (const m of altMatchers) {
          if (m(s)) return true;
        }
        return false;
      };
    case '!':
      return (s: string) => {
        for (const m of altMatchers) {
          if (m(s)) return false;
        }
        return true;
      };
    case '?':
      return (s: string) => {
        if (s === '') return true;
        for (const m of altMatchers) {
          if (m(s)) return true;
        }
        return false;
      };
    case '*':
      return (s: string) => {
        if (s === '') return true;
        const parts = s.split('/');
        return parts.every((p) => {
          for (const m of altMatchers) {
            if (m(p)) return true;
          }
          return false;
        });
      };
    case '@':
      return (s: string) => {
        for (const m of altMatchers) {
          if (m(s)) return true;
        }
        return false;
      };
    default:
      return compileGlobSegment(originalSeg ?? (op + inner), dot, false);
  }
}

function splitByPipe(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of s) {
    if (ch === '(') { depth++; current += ch; }
    else if (ch === ')') { depth--; current += ch; }
    else if (ch === '|' && depth === 0) { parts.push(current); current = ''; }
    else { current += ch; }
  }
  if (current) parts.push(current);
  return parts;
}

function compileGlobSegment(seg: string, dot: boolean, nocase: boolean): (s: string) => boolean {
  const len = seg.length;
  type Token = { type: 'lit'; val: string; upper?: string } | { type: 'star' } | { type: 'qmark' };
  const tokens: Token[] = [];
  let i = 0;

  while (i < len) {
    const ch = seg[i]!;
    if (ch === '*') {
      tokens.push({ type: 'star' });
      i++;
      if (i < len && seg[i] === '*') {
        i++;
      }
    } else if (ch === '?') {
      tokens.push({ type: 'qmark' });
      i++;
    } else {
      let lit = '';
      while (i < len && seg[i] !== '*' && seg[i] !== '?') {
        lit += seg[i]!;
        i++;
      }
      if (nocase) {
        tokens.push({ type: 'lit', val: lit.toLowerCase(), upper: lit.toUpperCase() });
      } else {
        tokens.push({ type: 'lit', val: lit });
      }
    }
  }

  if (tokens.length === 1 && tokens[0]!.type === 'star') {
    return (s: string) => {
      if (!dot && s.startsWith('.')) return false;
      return s.length > 0;
    };
  }

  const patternStartsDot = seg[0] === '.';

  if (nocase) {
    return (s: string): boolean => {
      const slen = s.length;
      if (!dot && !patternStartsDot && s.startsWith('.')) return false;
      return matchTokensCI(tokens, 0, s, 0, slen);
    };
  }

  return (s: string): boolean => {
    const slen = s.length;
    if (!dot && !patternStartsDot && s.startsWith('.')) return false;
    return matchTokens(tokens, 0, s, 0, slen);
  };
}

function matchTokens(
  tokens: Array<{ type: string; val?: string }>,
  ti: number,
  s: string,
  si: number,
  slen: number,
): boolean {
  const numTokens = tokens.length;

  while (ti < numTokens) {
    const tok = tokens[ti]!;
    if (tok.type === 'star') {
      ti++;
      if (ti === numTokens) return true;
      const rest = tokens.slice(ti);
      for (let j = si; j <= slen; j++) {
        if (matchTokensFrom(rest, 0, s, j, slen)) return true;
      }
      return false;
    } else if (tok.type === 'qmark') {
      if (si >= slen) return false;
      ti++;
      si++;
    } else {
      const lit = tok.val!;
      const litLen = lit.length;
      if (si + litLen > slen) return false;
      if (s.substring(si, si + litLen) !== lit) return false;
      ti++;
      si += litLen;
    }
  }

  return si === slen;
}

function matchTokensCI(
  tokens: Array<{ type: string; val?: string; upper?: string }>,
  ti: number,
  s: string,
  si: number,
  slen: number,
): boolean {
  const numTokens = tokens.length;

  while (ti < numTokens) {
    const tok = tokens[ti]!;
    if (tok.type === 'star') {
      ti++;
      if (ti === numTokens) return true;
      const rest = tokens.slice(ti);
      for (let j = si; j <= slen; j++) {
        if (matchTokensCIFrom(rest, 0, s, j, slen)) return true;
      }
      return false;
    } else if (tok.type === 'qmark') {
      if (si >= slen) return false;
      ti++;
      si++;
    } else {
      const lit = tok.val!;
      const upper = tok.upper!;
      const litLen = lit.length;
      if (si + litLen > slen) return false;
      for (let k = 0; k < litLen; k++) {
        const c = s.charCodeAt(si + k);
        if (c !== lit.charCodeAt(k) && c !== upper.charCodeAt(k)) return false;
      }
      ti++;
      si += litLen;
    }
  }

  return si === slen;
}

function matchTokensFrom(
  tokens: Array<{ type: string; val?: string }>,
  ti: number,
  s: string,
  si: number,
  slen: number,
): boolean {
  const numTokens = tokens.length;

  while (ti < numTokens) {
    const tok = tokens[ti]!;
    if (tok.type === 'star') {
      ti++;
      if (ti === numTokens) return true;
      const rest = tokens.slice(ti);
      for (let j = si; j <= slen; j++) {
        if (matchTokensFrom(rest, 0, s, j, slen)) return true;
      }
      return false;
    } else if (tok.type === 'qmark') {
      if (si >= slen) return false;
      ti++;
      si++;
    } else {
      const lit = tok.val!;
      const litLen = lit.length;
      if (si + litLen > slen) return false;
      if (s.substring(si, si + litLen) !== lit) return false;
      ti++;
      si += litLen;
    }
  }

  return si === slen;
}

function matchTokensCIFrom(
  tokens: Array<{ type: string; val?: string; upper?: string }>,
  ti: number,
  s: string,
  si: number,
  slen: number,
): boolean {
  const numTokens = tokens.length;

  while (ti < numTokens) {
    const tok = tokens[ti]!;
    if (tok.type === 'star') {
      ti++;
      if (ti === numTokens) return true;
      const rest = tokens.slice(ti);
      for (let j = si; j <= slen; j++) {
        if (matchTokensCIFrom(rest, 0, s, j, slen)) return true;
      }
      return false;
    } else if (tok.type === 'qmark') {
      if (si >= slen) return false;
      ti++;
      si++;
    } else {
      const lit = tok.val!;
      const upper = tok.upper!;
      const litLen = lit.length;
      if (si + litLen > slen) return false;
      for (let k = 0; k < litLen; k++) {
        const c = s.charCodeAt(si + k);
        if (c !== lit.charCodeAt(k) && c !== upper.charCodeAt(k)) return false;
      }
      ti++;
      si += litLen;
    }
  }

  return si === slen;
}
