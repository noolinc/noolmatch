import type { Options, MatchResult } from './types.js';

interface CompiledPattern {
  (path: string): boolean;
  test(path: string): MatchResult;
}

interface SegPattern {
  segs: string[];
  star: boolean;
  doubleStar: boolean;
  doubleStarEnd: boolean;
}

const EMPTY_ARRAY: string[] = [];

function parsePattern(
  pattern: string,
  opts: Options,
): SegPattern {
  const isGlobStar = !opts.noglobstar;
  const segs: string[] = [];
  let star = false;
  let doubleStar = false;
  let doubleStarEnd = false;

  let i = 0;
  const len = pattern.length;

  while (i < len) {
    let seg = '';

    while (i < len && pattern[i] !== '/') {
      seg += pattern[i]!;
      i++;
    }

    if (seg === '**' && isGlobStar) {
      doubleStar = true;
      doubleStarEnd = i >= len || pattern[i] === '/';
      segs.push(seg);
      if (i < len && pattern[i] === '/') i++;
      continue;
    }

    if (seg.includes('*')) {
      star = true;
    }
    segs.push(seg);
    if (i < len && pattern[i] === '/') i++;
  }

  return { segs, star, doubleStar, doubleStarEnd };
}

const DOT_RE = /^\./;
const STAR_RE = /^[^*]*/;
const SLASH_RE = /^\//;

function compileSegment(
  seg: string,
  dot: boolean,
): (s: string) => boolean {
  const len = seg.length;
  if (len === 0) return (s: string) => s === '';

  if (!seg.includes('*') && !seg.includes('?')) {
    return (s: string) => s === seg;
  }

  return compileGlobSegment(seg, dot);
}

function compileGlobSegment(
  seg: string,
  dot: boolean,
): (s: string) => boolean {
  const len = seg.length;
  let i = 0;

  type Token = { type: 'lit'; val: string } | { type: 'star' } | { type: 'qmark' };
  const tokens: Token[] = [];

  while (i < len) {
    const ch = seg[i]!;
    if (ch === '*') {
      tokens.push({ type: 'star' });
      i++;
    } else if (ch === '?') {
      tokens.push({ type: 'qmark' });
      i++;
    } else {
      let lit = '';
      while (i < len && seg[i] !== '*' && seg[i] !== '?') {
        lit += seg[i]!;
        i++;
      }
      tokens.push({ type: 'lit', val: lit });
    }
  }

  const numTokens = tokens.length;
  const tokenArr = tokens;

  if (numTokens === 1 && tokenArr[0]!.type === 'star') {
    return (s: string) => {
      if (!dot && s.startsWith('.')) return false;
      return true;
    };
  }

  return (s: string): boolean => {
    const slen = s.length;
    if (!dot && s.startsWith('.')) return false;
    return matchTokens(tokenArr, 0, s, 0, slen);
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

function compileExtglob(seg: string, dot: boolean): (s: string) => boolean {
  const extRe = /^([+?!@*](?:\([^)]+\)|[^)]*))/;
  const m = extRe.exec(seg);
  if (!m) return compileSegment(seg, dot);

  const prefix = m[1]!;
  const inner = seg.slice(prefix.length);
  const op = prefix[0];

  const innerMatch = inner.startsWith('(') && inner.endsWith(')')
    ? inner.slice(1, -1)
    : inner;

  const altParts = splitAlternatives(innerMatch);
  const altMatchers = altParts.map((a) => compileSegment(a, dot));

  switch (op) {
    case '+': {
      return (s: string) => {
        for (const m of altMatchers) {
          if (m(s)) return true;
        }
        return false;
      };
    }
    case '!': {
      return (s: string) => {
        for (const m of altMatchers) {
          if (m(s)) return false;
        }
        return true;
      };
    }
    case '?': {
      return (s: string) => {
        if (s === '') return true;
        for (const m of altMatchers) {
          if (m(s)) return true;
        }
        return false;
      };
    }
    case '*': {
      return (s: string) => {
        if (s === '') return true;
        const parts = splitByAlt(s);
        return parts.every((p) => {
          for (const m of altMatchers) {
            if (m(p)) return true;
          }
          return false;
        });
      };
    }
    case '@': {
      return (s: string) => {
        for (const m of altMatchers) {
          if (m(s)) return true;
        }
        return false;
      };
    }
    default:
      return compileSegment(seg, dot);
  }
}

function splitAlternatives(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of s) {
    if (ch === '(') {
      depth++;
      current += ch;
    } else if (ch === ')') {
      depth--;
      current += ch;
    } else if (ch === '|' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function splitByAlt(s: string): string[] {
  const parts: string[] = [];
  let current = '';
  for (const ch of s) {
    if (ch === '/') {
      if (current) parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function escapeRegex(s: string): string {
  return s.replace(/[-[\]{}()*+?.,\\^$|#]/g, '\\$&');
}

export function compile(pattern: string, opts: Options): CompiledPattern {
  const dot = opts.dot ?? false;
  const nocase = opts.nocase ?? false;
  const noext = opts.noext ?? false;
  const noglobstar = opts.noglobstar ?? false;
  const matchBase = opts.matchBase ?? false;

  const negated = !opts.nonegate && pattern.startsWith('!');
  const cleanPattern = negated ? pattern.slice(1) : pattern;

  const { segs, star, doubleStar, doubleStarEnd } = parsePattern(cleanPattern, opts);

  const segMatchers = segs.map((seg) => {
    if (!noext && seg.includes('@') || seg.includes('+') || seg.includes('!') || seg.includes('?') && seg.includes('(')) {
      return compileExtglob(seg, dot);
    }
    return compileSegment(seg, dot);
  });

  const isCaseInsensitive = nocase;

  if (doubleStar) {
    const nonStarSegs: Array<{ index: number; matcher: (s: string) => boolean }> = [];
    for (let i = 0; i < segMatchers.length; i++) {
      if (segs[i] !== '**') {
        nonStarSegs.push({ index: i, matcher: segMatchers[i]! });
      }
    }

    const compiled: CompiledPattern = ((path: string) => {
      const result = compiled.test(path);
      return negated ? !result.matched : result.matched;
    }) as CompiledPattern;

    compiled.test = (path: string): MatchResult => {
      const segments = path.split('/');
      const segCount = segments.length;
      const patternSegs = segs;
      const patternLen = patternSegs.length;

      if (matchBase && !star && segCount === 1) {
        const lastSeg = segments[0]!;
        const lastPattern = segs[segs.length - 1]!;
        if (lastSeg === lastPattern || (lastPattern.includes('*') && compileSegment(lastPattern, dot)(lastSeg))) {
          return { matched: true, index: 0 };
        }
      }

      if (patternLen === 1 && segs[0] === '**') {
        if (!dot && segments.some((s) => s.startsWith('.'))) {
          return negated
            ? { matched: true, index: -1 }
            : { matched: false, index: -1 };
        }
        return negated
          ? { matched: false, index: -1 }
          : { matched: true, index: 0 };
      }

      if (doubleStarEnd) {
        const starSegCount = patternLen - 1;
        if (segCount < starSegCount) {
          return negated
            ? { matched: true, index: -1 }
            : { matched: false, index: -1 };
        }

        for (let pi = 0; pi < starSegCount; pi++) {
          if (segs[pi] === '**') continue;
          if (!segMatchers[pi]!(segments[pi]!)) {
            return negated
              ? { matched: true, index: -1 }
              : { matched: false, index: -1 };
          }
        }

        return negated
          ? { matched: false, index: -1 }
          : { matched: true, index: 0 };
      }

      if (nonStarSegs.length === 0) {
        return negated
          ? { matched: false, index: -1 }
          : { matched: true, index: 0 };
      }

      for (const { index: pi, matcher } of nonStarSegs) {
        let found = false;
        for (let si = 0; si < segCount; si++) {
          if (!dot && segments[si]!.startsWith('.')) continue;
          if (matcher(segments[si]!)) {
            found = true;
            break;
          }
        }
        if (!found) {
          return negated
            ? { matched: true, index: -1 }
            : { matched: false, index: -1 };
        }
      }

      return negated
        ? { matched: false, index: -1 }
        : { matched: true, index: 0 };
    };

    return compiled;
  }

  if (!star && !doubleStar) {
    const compiled: CompiledPattern = ((path: string) => {
      const result = compiled.test(path);
      return negated ? !result.matched : result.matched;
    }) as CompiledPattern;

    compiled.test = (path: string): MatchResult => {
      const segments = path.split('/');
      const segCount = segments.length;
      const patternLen = segs.length;

      if (matchBase && segCount === 1 && patternLen === 1) {
        const match = segMatchers[0]!(segments[0]!);
        return negated
          ? { matched: !match, index: match ? -1 : 0 }
          : { matched: match, index: match ? 0 : -1 };
      }

      if (segCount !== patternLen) {
        return negated
          ? { matched: true, index: -1 }
          : { matched: false, index: -1 };
      }

      for (let i = 0; i < patternLen; i++) {
        if (!segMatchers[i]!(segments[i]!)) {
          return negated
            ? { matched: true, index: -1 }
            : { matched: false, index: -1 };
        }
      }

      return negated
        ? { matched: false, index: -1 }
        : { matched: true, index: 0 };
    };

    return compiled;
  }

  if (star && segs.length === 1) {
    const segMatch = segMatchers[0]!;
    const compiled: CompiledPattern = ((path: string) => {
      const result = compiled.test(path);
      return negated ? !result.matched : result.matched;
    }) as CompiledPattern;

    compiled.test = (path: string): MatchResult => {
      const segments = path.split('/');
      const segCount = segments.length;

      for (let i = 0; i < segCount; i++) {
        if (!dot && segments[i]!.startsWith('.')) continue;
        if (segMatch(segments[i]!)) {
          return negated
            ? { matched: false, index: -1 }
            : { matched: true, index: i };
        }
      }

      if (segMatch('')) {
        return negated
          ? { matched: false, index: -1 }
          : { matched: true, index: 0 };
      }

      return negated
        ? { matched: true, index: -1 }
        : { matched: false, index: -1 };
    };

    return compiled;
  }

  const compiled: CompiledPattern = ((path: string) => {
    const result = compiled.test(path);
    return negated ? !result.matched : result.matched;
  }) as CompiledPattern;

  compiled.test = (path: string): MatchResult => {
    const segments = path.split('/');
    const segCount = segments.length;
    const patternLen = segs.length;

    if (matchBase && !star && segCount === 1) {
      const lastSeg = segments[0]!;
      const lastSegIdx = segs.length - 1;
      const lastSegStr = segs[lastSegIdx]!;
      const lastMatcher = segMatchers[lastSegIdx]!;

      if (lastSeg === lastSegStr || (lastSegStr.includes('*') && lastMatcher(lastSeg))) {
        const prevSegs = segs.slice(0, lastSegIdx);
        const prevMatchers = segMatchers.slice(0, lastSegIdx);
        const prevSegments = segments.slice(0, 0);
        if (prevSegments.length === prevSegs.length) {
          let allMatch = true;
          for (let i = 0; i < prevSegs.length; i++) {
            if (!prevMatchers[i]!(prevSegments[i]!)) {
              allMatch = false;
              break;
            }
          }
          if (allMatch) {
            return negated
              ? { matched: false, index: -1 }
              : { matched: true, index: 0 };
          }
        }
      }
    }

    if (segCount < patternLen) {
      return negated
        ? { matched: true, index: -1 }
        : { matched: false, index: -1 };
    }

    for (let pi = 0; pi < patternLen; pi++) {
      const seg = segs[pi]!;
      const segMatch = segMatchers[pi]!;

      if (seg === '**') {
        if (pi === patternLen - 1) {
          return negated
            ? { matched: false, index: -1 }
            : { matched: true, index: 0 };
        }
        const restSegs = segs.slice(pi + 1);
        const restMatchers = segMatchers.slice(pi + 1);
        const restPatternLen = restSegs.length;

        if (restPatternLen === 0) {
          return negated
            ? { matched: false, index: -1 }
            : { matched: true, index: 0 };
        }

        for (let si = pi; si <= segCount - restPatternLen; si++) {
          let allMatch = true;
          for (let rpi = 0; rpi < restPatternLen; rpi++) {
            if (!restMatchers[rpi]!(segments[si + rpi]!)) {
              allMatch = false;
              break;
            }
          }
          if (allMatch) {
            return negated
              ? { matched: false, index: -1 }
              : { matched: true, index: si };
          }
        }
        return negated
          ? { matched: true, index: -1 }
          : { matched: false, index: -1 };
      }

      if (pi >= segCount) {
        return negated
          ? { matched: true, index: -1 }
          : { matched: false, index: -1 };
      }

      if (seg.includes('*') || seg.includes('?')) {
        if (!matchGlobSegment(segMatch, segments, pi, segCount, dot)) {
          return negated
            ? { matched: true, index: -1 }
            : { matched: false, index: -1 };
        }
      } else {
        if (!segMatch(segments[pi]!)) {
          return negated
            ? { matched: true, index: -1 }
            : { matched: false, index: -1 };
        }
      }
    }

    return negated
      ? { matched: false, index: -1 }
      : { matched: true, index: 0 };
  };

  return compiled;
}

function matchGlobSegment(
  matcher: (s: string) => boolean,
  segments: string[],
  pi: number,
  segCount: number,
  dot: boolean,
): boolean {
  if (pi >= segCount) return false;
  if (!dot && segments[pi]!.startsWith('.')) return false;
  return matcher(segments[pi]!);
}
