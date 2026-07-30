import type { Options, Matcher, MatchResult } from './types.js';
import { compile } from './compiler.js';
import { expandBraces } from './braces.js';

export function noolmatch(pattern: string, options?: Options): Matcher {
  const opts: Options = { ...options };

  if (!opts.nobrace) {
    const expanded = expandBraces(pattern);
    if (expanded.length > 1) {
      const matchers = expanded.map((p) => compile(p, opts));
      const matcher = ((path: string) => {
        for (const m of matchers) {
          if (m(path)) return true;
        }
        return false;
      }) as Matcher;
      matcher.pattern = pattern;
      matcher.options = opts;
      matcher.test = (path: string): MatchResult => {
        for (const m of matchers) {
          const r = m.test(path);
          if (r.matched) return r;
        }
        return { matched: false, index: -1 };
      };
      return matcher;
    }
  }

  const compiled = compile(pattern, opts);
  const matcher = ((path: string) => {
    return compiled(path);
  }) as Matcher;
  matcher.pattern = pattern;
  matcher.options = opts;
  matcher.test = (path: string): MatchResult => {
    return compiled.test(path);
  };
  return matcher;
}

export function match(pattern: string, path: string, options?: Options): boolean {
  return noolmatch(pattern, options)(path);
}

export function createMatcher(pattern: string, options?: Options): Matcher {
  return noolmatch(pattern, options);
}

export function filter(paths: string[], pattern: string, options?: Options): string[] {
  const m = noolmatch(pattern, options);
  return paths.filter((p) => m(p));
}
