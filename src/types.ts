export interface Options {
  /** Enable dot-file matching (dot files are not matched by default with `*`, `**`, etc.) */
  dot?: boolean;
  /** Enable negation patterns (e.g. `!*.js`) */
  nonegate?: boolean;
  /** Enable nocase matching (case-insensitive) */
  nocase?: boolean;
  /** Match directories only */
  matchBase?: boolean;
  /** Enable brace expansion: `{a,b}` and `{1..5}` */
  nobrace?: boolean;
  /** Enable extglob patterns: `+(a|b)`, `!(a|b)`, `?(a|b)`, `*(a|b)`, `@(a|b)` */
  noext?: boolean;
  /** Disable all star-globbing (`*` and `**` won't match `/`) */
  noglobstar?: boolean;
  /** Windows path separators (accept both `/` and `\`) */
  windowsPathsNoEscape?: boolean;
  /** Comparison function for nocase (default: locale-aware case-insensitive) */
  nocaseComparison?: (a: string, b: string) => boolean;
}

export type Matcher = {
  (path: string): boolean;
  /** The compiled pattern string */
  pattern: string;
  /** The options used */
  options: Options;
  /** Test if path matches, returning detailed result */
  test(path: string): MatchResult;
};

export interface MatchResult {
  matched: boolean;
  /** The parts of the pattern that matched */
  matchedParts?: string[];
  /** Index where match starts (-1 if no match) */
  index: number;
}
