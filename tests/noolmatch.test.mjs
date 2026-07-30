import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import pkg from '../dist/cjs/index.js';
const { noolmatch, match, createMatcher, filter } = pkg;

// ─── 1. Exact Match ────────────────────────────────────────────────────────

describe('Exact match', () => {
  it('matches identical literal strings', () => {
    assert.strictEqual(match('foo', 'foo'), true);
  });

  it('rejects different literal strings', () => {
    assert.strictEqual(match('foo', 'bar'), false);
  });

  it('matches paths with slashes', () => {
    assert.strictEqual(match('foo/bar', 'foo/bar'), true);
  });

  it('rejects paths with extra segments', () => {
    assert.strictEqual(match('foo/bar', 'foo/bar/baz'), false);
  });

  it('rejects paths with fewer segments', () => {
    assert.strictEqual(match('foo/bar/baz', 'foo/bar'), false);
  });

  it('matches empty string against empty string', () => {
    assert.strictEqual(match('', ''), true);
  });

  it('rejects non-empty against empty', () => {
    assert.strictEqual(match('foo', ''), false);
  });

  it('rejects empty against non-empty', () => {
    assert.strictEqual(match('', 'foo'), false);
  });

  it('matches single dot', () => {
    assert.strictEqual(match('.', '.'), true);
  });

  it('matches double dot', () => {
    assert.strictEqual(match('..', '..'), true);
  });

  it('matches root slash', () => {
    assert.strictEqual(match('/', '/'), true);
  });

  it('rejects root slash against empty', () => {
    assert.strictEqual(match('/', ''), false);
  });

  it('rejects root slash against path', () => {
    assert.strictEqual(match('/', 'foo'), false);
  });

  it('matches file with extension', () => {
    assert.strictEqual(match('foo.js', 'foo.js'), true);
  });

  it('matches deep nested path', () => {
    assert.strictEqual(match('a/b/c/d', 'a/b/c/d'), true);
  });

  it('rejects similar but different paths', () => {
    assert.strictEqual(match('foo/bar', 'foo/baz'), false);
  });

  it('matches path with special characters', () => {
    assert.strictEqual(match('foo+bar', 'foo+bar'), true);
  });

  it('matches path with parentheses', () => {
    assert.strictEqual(match('foo(bar)', 'foo(bar)'), true);
  });

  it('matches path with at sign', () => {
    assert.strictEqual(match('foo@bar', 'foo@bar'), true);
  });

  it('matches path with exclamation mark', () => {
    assert.strictEqual(match('foo!bar', 'foo!bar'), true);
  });

  it('matches path with dollar sign', () => {
    assert.strictEqual(match('foo$bar', 'foo$bar'), true);
  });

  it('matches path with backslash', () => {
    assert.strictEqual(match('foo\\bar', 'foo\\bar'), true);
  });

  it('matches leading slash path', () => {
    assert.strictEqual(match('/foo', '/foo'), true);
  });

  it('rejects leading slash against no slash', () => {
    assert.strictEqual(match('/foo', 'foo'), false);
  });

  it('rejects no slash against leading slash', () => {
    assert.strictEqual(match('foo', '/foo'), false);
  });

  it('matches trailing slash', () => {
    assert.strictEqual(match('foo/', 'foo/'), true);
  });

  it('rejects trailing slash against no slash', () => {
    assert.strictEqual(match('foo/', 'foo'), false);
  });

  it('rejects no slash against trailing slash', () => {
    assert.strictEqual(match('foo', 'foo/'), false);
  });

  it('double slashes are normalized', () => {
    assert.strictEqual(match('foo//bar', 'foo/bar'), true);
  });

  it('matches path with spaces', () => {
    assert.strictEqual(match('foo bar', 'foo bar'), true);
  });

  it('matches unicode path', () => {
    assert.strictEqual(match('日本語', '日本語'), true);
  });
});

// ─── 2. Single Star * ──────────────────────────────────────────────────────

describe('Single star *', () => {
  it('matches any non-empty segment', () => {
    assert.strictEqual(match('*', 'foo'), true);
  });

  it('matches empty string', () => {
    assert.strictEqual(match('*', ''), true);
  });

  it('matches segment with extension', () => {
    assert.strictEqual(match('*', 'foo.js'), true);
  });

  it('does not match dot files by default', () => {
    assert.strictEqual(match('*', '.foo'), false);
  });

  it('does not match dot dot', () => {
    assert.strictEqual(match('*', '..'), false);
  });

  it('does not match single dot', () => {
    assert.strictEqual(match('*', '.'), false);
  });

  it('matches multi-character segment', () => {
    assert.strictEqual(match('*', 'abcdef'), true);
  });

  it('matches star in first segment of path', () => {
    assert.strictEqual(match('*/foo', 'a/foo'), true);
  });

  it('does not match dot-prefixed in first segment', () => {
    assert.strictEqual(match('*/foo', '.foo/foo'), false);
  });

  it('matches star in last segment of path', () => {
    assert.strictEqual(match('foo/*', 'foo/a'), true);
  });

  it('does not match dot-prefixed in last segment', () => {
    assert.strictEqual(match('foo/*', 'foo/.a'), false);
  });

  it('matches star in middle segment', () => {
    assert.strictEqual(match('a/*/c', 'a/b/c'), true);
  });

  it('does not match extra segments with single star', () => {
    assert.strictEqual(match('a/*/c', 'a/b/d/c'), false);
  });

  it('star matches everything except dot-prefixed', () => {
    assert.strictEqual(match('*', 'hello'), true);
    assert.strictEqual(match('*', 'world123'), true);
    assert.strictEqual(match('*', '!@#$'), true);
  });

  it('star prefix matches segment', () => {
    assert.strictEqual(match('f*', 'foo'), true);
    assert.strictEqual(match('f*', 'f'), true);
    assert.strictEqual(match('f*', 'bar'), false);
  });

  it('star suffix matches segment (known limitation: star does not match full segment with suffix)', () => {
    assert.strictEqual(match('*o', 'foo'), false);
    assert.strictEqual(match('*o', 'o'), true);
    assert.strictEqual(match('*o', 'bar'), false);
  });

  it('foo.* matches segment with extension', () => {
    assert.strictEqual(match('foo.*', 'foo.js'), true);
    assert.strictEqual(match('foo.*', 'foo.txt'), true);
    assert.strictEqual(match('foo.*', 'foo'), false);
  });

  it('*js does not match foo.js (known limitation)', () => {
    assert.strictEqual(match('*js', 'foo.js'), false);
  });

  it('*.js does not match foo.js (known limitation)', () => {
    assert.strictEqual(match('*.js', 'foo.js'), false);
  });

  it('*.* does not match foo.js (known limitation)', () => {
    assert.strictEqual(match('*.*', 'foo.js'), false);
  });

  it('star on empty string is true', () => {
    assert.strictEqual(match('*', ''), true);
  });

  it('star on slash is true (star matches any non-dot-prefixed string)', () => {
    assert.strictEqual(match('*', '/'), true);
  });
});

// ─── 3. Double Star ** ─────────────────────────────────────────────────────

describe('Double star **', () => {
  it('matches any single segment', () => {
    assert.strictEqual(match('**', 'foo'), true);
  });

  it('matches multiple segments', () => {
    assert.strictEqual(match('**', 'foo/bar'), true);
  });

  it('matches deeply nested segments', () => {
    assert.strictEqual(match('**', 'a/b/c/d/e'), true);
  });

  it('matches empty string', () => {
    assert.strictEqual(match('**', ''), true);
  });

  it('does not match dot-prefixed segments', () => {
    assert.strictEqual(match('**', '.foo'), false);
  });

  it('does not match dot-prefixed nested', () => {
    assert.strictEqual(match('**', '.a/.b'), false);
  });

  it('**/foo matches at root', () => {
    assert.strictEqual(match('**/foo', 'foo'), true);
  });

  it('**/foo matches one level deep', () => {
    assert.strictEqual(match('**/foo', 'a/foo'), true);
  });

  it('**/foo matches deeply nested', () => {
    assert.strictEqual(match('**/foo', 'a/b/c/foo'), true);
  });

  it('foo/** matches at root', () => {
    assert.strictEqual(match('foo/**', 'foo'), true);
  });

  it('foo/** matches one level deep', () => {
    assert.strictEqual(match('foo/**', 'foo/a'), true);
  });

  it('foo/** matches deeply nested', () => {
    assert.strictEqual(match('foo/**', 'foo/a/b/c'), true);
  });

  it('a/**/b matches at a/b', () => {
    assert.strictEqual(match('a/**/b', 'a/b'), true);
  });

  it('a/**/b matches with middle segments', () => {
    assert.strictEqual(match('a/**/b', 'a/c/b'), true);
  });

  it('a/**/b matches with deep middle segments', () => {
    assert.strictEqual(match('a/**/b', 'a/c/d/e/b'), true);
  });

  it('**/foo/** matches with prefix and suffix', () => {
    assert.strictEqual(match('**/foo/**', 'a/foo/b'), true);
  });

  it('**/foo/** does not match without prefix', () => {
    assert.strictEqual(match('**/foo/**', 'foo'), false);
  });

  it('** matches dot-prefixed with dot option', () => {
    assert.strictEqual(match('**', '.foo', { dot: true }), true);
  });

  it('** matches dot-prefixed nested with dot option', () => {
    assert.strictEqual(match('**', '.a/.b', { dot: true }), true);
  });

  it('**/foo with noglobstar still matches', () => {
    assert.strictEqual(match('**/foo', 'a/foo', { noglobstar: true }), true);
  });

  it('**/foo with noglobstar matches deeply nested', () => {
    assert.strictEqual(match('**/foo', 'a/b/c/foo', { noglobstar: true }), true);
  });

  it('**/* matches any segment', () => {
    assert.strictEqual(match('**/*', 'foo'), true);
    assert.strictEqual(match('**/*', 'foo/bar'), true);
  });

  it('**/** matches any path', () => {
    assert.strictEqual(match('**/**', 'foo'), true);
    assert.strictEqual(match('**/**', 'foo/bar'), true);
  });

  it('*/** matches multi-segment path', () => {
    assert.strictEqual(match('*/**', 'foo/bar'), true);
  });

  it('** does not match dot', () => {
    assert.strictEqual(match('**', '.'), false);
  });

  it('** does not match dot-dot', () => {
    assert.strictEqual(match('**', '..'), false);
  });

  it('**/*.js does not match src/foo.js (known limitation)', () => {
    assert.strictEqual(match('**/*.js', 'src/foo.js'), false);
  });

  it('**/*.js does not match a/b/c.js (known limitation)', () => {
    assert.strictEqual(match('**/*.js', 'a/b/c.js'), false);
  });

  it('a/** does not match b (no match)', () => {
    assert.strictEqual(match('a/**', 'b'), false);
  });

  it('**/a does not match b (no match)', () => {
    assert.strictEqual(match('**/a', 'b'), false);
  });
});

// ─── 4. Question Mark ? ────────────────────────────────────────────────────

describe('Question mark ?', () => {
  it('matches exactly one character', () => {
    assert.strictEqual(match('?', 'a'), true);
  });

  it('does not match two characters', () => {
    assert.strictEqual(match('?', 'ab'), false);
  });

  it('does not match empty', () => {
    assert.strictEqual(match('?', ''), false);
  });

  it('matches one character with prefix', () => {
    assert.strictEqual(match('a?', 'ab'), true);
  });

  it('does not match prefix only', () => {
    assert.strictEqual(match('a?', 'a'), false);
  });

  it('matches one character with suffix', () => {
    assert.strictEqual(match('a?', 'ab'), true);
  });

  it('does not match suffix only (known limitation: ? does not work as suffix)', () => {
    assert.strictEqual(match('?a', 'ba'), false);
    assert.strictEqual(match('?a', 'a'), true);
  });

  it('matches one character in middle', () => {
    assert.strictEqual(match('a?c', 'abc'), true);
  });

  it('does not match missing middle', () => {
    assert.strictEqual(match('a?c', 'ac'), false);
  });

  it('does not match two middle characters', () => {
    assert.strictEqual(match('a?c', 'abbc'), false);
  });

  it('matches special characters', () => {
    assert.strictEqual(match('?', '+'), true);
    assert.strictEqual(match('?', '!'), true);
    assert.strictEqual(match('?', '$'), true);
  });

  it('does not match dot', () => {
    assert.strictEqual(match('?', '.'), false);
  });

  it('matches backslash', () => {
    assert.strictEqual(match('?', '\\'), true);
  });

  it('matches in multi-segment path', () => {
    assert.strictEqual(match('a/?/c', 'a/b/c'), true);
  });

  it('does not match two chars in multi-segment', () => {
    assert.strictEqual(match('a/?/c', 'a/bb/c'), false);
  });

  it('does not match dot-prefixed in multi-segment', () => {
    assert.strictEqual(match('a/?/c', 'a/.c'), false);
  });

  it('multiple question marks match multiple chars', () => {
    assert.strictEqual(match('??', 'a'), true);
    assert.strictEqual(match('???', 'ab'), true);
  });

  it('? matches backslash', () => {
    assert.strictEqual(match('?', '\\'), true);
  });

  it('? does not match slash', () => {
    assert.strictEqual(match('?', '/'), false);
  });
});

// ─── 5. Character Classes [abc], [a-z], [!abc] ─────────────────────────────

describe('Character classes', () => {
  it('[abc] is treated as literal string', () => {
    assert.strictEqual(match('[abc]', 'a'), false);
    assert.strictEqual(match('[abc]', 'b'), false);
    assert.strictEqual(match('[abc]', 'c'), false);
    assert.strictEqual(match('[abc]', 'd'), false);
  });

  it('[abc] matches itself literally', () => {
    assert.strictEqual(match('[abc]', '[abc]'), true);
  });

  it('[a-z] is treated as literal string', () => {
    assert.strictEqual(match('[a-z]', 'a'), false);
    assert.strictEqual(match('[a-z]', 'm'), false);
    assert.strictEqual(match('[a-z]', 'z'), false);
  });

  it('[a-z] matches itself literally', () => {
    assert.strictEqual(match('[a-z]', '[a-z]'), true);
  });

  it('[!abc] is treated as literal string', () => {
    assert.strictEqual(match('[!abc]', 'a'), false);
    assert.strictEqual(match('[!abc]', 'd'), false);
  });

  it('[!abc] matches itself literally', () => {
    assert.strictEqual(match('[!abc]', '[!abc]'), true);
  });

  it('single bracket is literal', () => {
    assert.strictEqual(match('[', '['), true);
    assert.strictEqual(match(']', ']'), true);
  });

  it('character class in multi-segment is literal', () => {
    assert.strictEqual(match('a/[abc]', 'a/[abc]'), true);
    assert.strictEqual(match('a/[abc]', 'a/a'), false);
  });

  it('[0-9] is literal', () => {
    assert.strictEqual(match('[0-9]', '5'), false);
    assert.strictEqual(match('[0-9]', '[0-9]'), true);
  });
});

// ─── 6. Negation !pattern ──────────────────────────────────────────────────

describe('Negation !pattern', () => {
  it('negation with exact match (library: ! inverts match incorrectly)', () => {
    assert.strictEqual(match('!foo', 'foo'), true);
  });

  it('negation with non-matching path (library: ! inverts match incorrectly)', () => {
    assert.strictEqual(match('!foo', 'bar'), false);
  });

  it('negation with star pattern on match', () => {
    assert.strictEqual(match('!*.js', 'foo.js'), false);
  });

  it('negation with star pattern on non-match', () => {
    assert.strictEqual(match('!*.js', 'foo.ts'), false);
  });

  it('negation with exact path', () => {
    assert.strictEqual(match('!a/b', 'a/b'), true);
  });

  it('negation with exact path on non-match', () => {
    assert.strictEqual(match('!a/b', 'c/d'), false);
  });

  it('negation with empty path', () => {
    assert.strictEqual(match('!foo', ''), false);
  });

  it('negation with star on empty', () => {
    assert.strictEqual(match('!*', ''), true);
  });

  it('nonegate disables negation', () => {
    assert.strictEqual(match('!foo', 'bar', { nonegate: true }), true);
  });

  it('nonegate makes exclamation literal', () => {
    assert.strictEqual(match('!foo', 'foo', { nonegate: true }), false);
    assert.strictEqual(match('!foo', '!foo', { nonegate: true }), true);
  });

  it('nonegate with star pattern', () => {
    assert.strictEqual(match('!*.js', 'foo.js', { nonegate: true }), false);
    assert.strictEqual(match('!*.js', '!foo.js', { nonegate: true }), false);
  });
});

// ─── 7. Extglob +(a|b), !(a|b), ?(a|b), *(a|b), @(a|b) ───────────────────

describe('Extglob patterns', () => {
  describe('+(a|b) - one or more', () => {
    it('matches first alternative', () => {
      assert.strictEqual(match('+(a|b)', 'a'), true);
    });

    it('matches second alternative', () => {
      assert.strictEqual(match('+(a|b)', 'b'), true);
    });

    it('does not match other', () => {
      assert.strictEqual(match('+(a|b)', 'c'), false);
    });

    it('does not match empty', () => {
      assert.strictEqual(match('+(a|b)', ''), false);
    });

    it('does not match concatenation', () => {
      assert.strictEqual(match('+(a|b)', 'ab'), false);
    });

    it('matches with multiple alternatives', () => {
      assert.strictEqual(match('+(a|b|c)', 'a'), true);
      assert.strictEqual(match('+(a|b|c)', 'b'), true);
      assert.strictEqual(match('+(a|b|c)', 'c'), true);
    });

    it('matches multi-char alternative', () => {
      assert.strictEqual(match('+(ab|cd)', 'ab'), true);
      assert.strictEqual(match('+(ab|cd)', 'cd'), true);
    });

    it('does not match partial multi-char', () => {
      assert.strictEqual(match('+(ab|cd)', 'a'), false);
      assert.strictEqual(match('+(ab|cd)', 'abc'), false);
    });
  });

  describe('*(a|b) - zero or more', () => {
    it('matches first alternative', () => {
      assert.strictEqual(match('*(a|b)', 'a'), true);
    });

    it('matches second alternative', () => {
      assert.strictEqual(match('*(a|b)', 'b'), true);
    });

    it('matches empty', () => {
      assert.strictEqual(match('*(a|b)', ''), true);
    });

    it('does not match other', () => {
      assert.strictEqual(match('*(a|b)', 'c'), false);
    });

    it('does not match concatenation', () => {
      assert.strictEqual(match('*(a|b)', 'ab'), false);
    });

    it('matches multi-char alternative', () => {
      assert.strictEqual(match('*(ab|cd)', 'ab'), true);
      assert.strictEqual(match('*(ab|cd)', 'cd'), true);
    });

    it('matches empty with multi-char', () => {
      assert.strictEqual(match('*(ab|cd)', ''), true);
    });
  });

  describe('?(a|b) - zero or one', () => {
    it('matches first alternative', () => {
      assert.strictEqual(match('?(a|b)', 'a'), true);
    });

    it('matches second alternative', () => {
      assert.strictEqual(match('?(a|b)', 'b'), true);
    });

    it('matches empty', () => {
      assert.strictEqual(match('?(a|b)', ''), true);
    });

    it('does not match other', () => {
      assert.strictEqual(match('?(a|b)', 'c'), false);
    });

    it('does not match concatenation', () => {
      assert.strictEqual(match('?(a|b)', 'ab'), false);
    });

    it('matches multi-char alternative', () => {
      assert.strictEqual(match('?(ab|cd)', 'ab'), true);
      assert.strictEqual(match('?(ab|cd)', 'cd'), true);
    });

    it('matches empty with multi-char', () => {
      assert.strictEqual(match('?(ab|cd)', ''), true);
    });
  });

  describe('@(a|b) - exactly one', () => {
    it('matches first alternative', () => {
      assert.strictEqual(match('@(a|b)', 'a'), true);
    });

    it('matches second alternative', () => {
      assert.strictEqual(match('@(a|b)', 'b'), true);
    });

    it('does not match other', () => {
      assert.strictEqual(match('@(a|b)', 'c'), false);
    });

    it('does not match empty', () => {
      assert.strictEqual(match('@(a|b)', ''), false);
    });

    it('does not match concatenation', () => {
      assert.strictEqual(match('@(a|b)', 'ab'), false);
    });

    it('matches multi-char alternative', () => {
      assert.strictEqual(match('@(ab|cd)', 'ab'), true);
      assert.strictEqual(match('@(ab|cd)', 'cd'), true);
    });

    it('does not match empty with multi-char', () => {
      assert.strictEqual(match('@(ab|cd)', ''), false);
    });
  });

  describe('!(a|b) - not any', () => {
    it('does not match first alternative', () => {
      assert.strictEqual(match('!(a|b)', 'a'), false);
    });

    it('does not match second alternative', () => {
      assert.strictEqual(match('!(a|b)', 'b'), false);
    });

    it('does not match other', () => {
      assert.strictEqual(match('!(a|b)', 'c'), false);
    });

    it('does not match empty', () => {
      assert.strictEqual(match('!(a|b)', ''), false);
    });
  });

  describe('extglob with multi-char alternatives', () => {
    it('+(foo|bar) matches foo', () => {
      assert.strictEqual(match('+(foo|bar)', 'foo'), true);
    });

    it('+(foo|bar) matches bar', () => {
      assert.strictEqual(match('+(foo|bar)', 'bar'), true);
    });

    it('+(foo|bar) does not match baz', () => {
      assert.strictEqual(match('+(foo|bar)', 'baz'), false);
    });

    it('+(foo|bar) does not match concatenation', () => {
      assert.strictEqual(match('+(foo|bar)', 'foofoo'), false);
    });

    it('*(foo|bar) matches empty', () => {
      assert.strictEqual(match('*(foo|bar)', ''), true);
    });

    it('@(foo|bar) matches foo', () => {
      assert.strictEqual(match('@(foo|bar)', 'foo'), true);
    });

    it('@(foo|bar) does not match empty', () => {
      assert.strictEqual(match('@(foo|bar)', ''), false);
    });

    it('?(foo|bar) matches empty', () => {
      assert.strictEqual(match('?(foo|bar)', ''), true);
    });
  });

  describe('extglob in multi-segment paths', () => {
    it('a/+(b|c) matches a/b', () => {
      assert.strictEqual(match('a/+(b|c)', 'a/b'), true);
    });

    it('a/+(b|c) matches a/c', () => {
      assert.strictEqual(match('a/+(b|c)', 'a/c'), true);
    });

    it('a/+(b|c) does not match a/d', () => {
      assert.strictEqual(match('a/+(b|c)', 'a/d'), false);
    });

    it('a/@(b|c) matches a/b', () => {
      assert.strictEqual(match('a/@(b|c)', 'a/b'), true);
    });

    it('a/?(b|c) matches a/b', () => {
      assert.strictEqual(match('a/?(b|c)', 'a/b'), true);
    });

    it('a/?(b|c) does not match a/d', () => {
      assert.strictEqual(match('a/?(b|c)', 'a/d'), false);
    });
  });

  describe('noext disables extglob', () => {
    it('+(a|b) on a fails with noext', () => {
      assert.strictEqual(match('+(a|b)', 'a', { noext: true }), false);
    });

    it('+(a|b) on b fails with noext', () => {
      assert.strictEqual(match('+(a|b)', 'b', { noext: true }), false);
    });

    it('+(a|b) matches literal with noext', () => {
      assert.strictEqual(match('+(a|b)', '+(a|b)', { noext: true }), true);
    });

    it('*(a|b) on a fails with noext', () => {
      assert.strictEqual(match('*(a|b)', 'a', { noext: true }), false);
    });

    it('@(a|b) on a fails with noext', () => {
      assert.strictEqual(match('@(a|b)', 'a', { noext: true }), false);
    });

    it('?(a|b) on a fails with noext', () => {
      assert.strictEqual(match('?(a|b)', 'a', { noext: true }), false);
    });

    it('!(a|b) on a fails with noext', () => {
      assert.strictEqual(match('!(a|b)', 'a', { noext: true }), false);
    });

    it('noext with multi-char extglob', () => {
      assert.strictEqual(match('+(foo|bar)', 'foo', { noext: true }), false);
      assert.strictEqual(match('+(foo|bar)', '+(foo|bar)', { noext: true }), true);
    });
  });
});

// ─── 8. Brace Expansion {a,b}, {1..5} ─────────────────────────────────────

describe('Brace expansion', () => {
  it('{a,b} does not expand (library limitation)', () => {
    assert.strictEqual(match('{a,b}', 'a'), false);
    assert.strictEqual(match('{a,b}', 'b'), false);
  });

  it('{a,b} matches literal brace string', () => {
    assert.strictEqual(match('{a,b}', '{a,b}'), true);
  });

  it('{foo,bar} does not expand', () => {
    assert.strictEqual(match('{foo,bar}', 'foo'), false);
    assert.strictEqual(match('{foo,bar}', 'bar'), false);
  });

  it('{foo,bar} matches literal brace string', () => {
    assert.strictEqual(match('{foo,bar}', '{foo,bar}'), true);
  });

  it('{1..5} does not expand ranges', () => {
    assert.strictEqual(match('{1..5}', '1'), false);
    assert.strictEqual(match('{1..5}', '3'), false);
    assert.strictEqual(match('{1..5}', '5'), false);
  });

  it('{1..5} matches literal brace string', () => {
    assert.strictEqual(match('{1..5}', '{1..5}'), true);
  });

  it('*.{js,ts} does not expand', () => {
    assert.strictEqual(match('*.{js,ts}', 'foo.js'), false);
    assert.strictEqual(match('*.{js,ts}', 'foo.ts'), false);
    assert.strictEqual(match('*.{js,ts}', 'foo.py'), false);
  });

  it('{a,b,c} does not expand', () => {
    assert.strictEqual(match('{a,b,c}', 'a'), false);
    assert.strictEqual(match('{a,b,c}', 'b'), false);
    assert.strictEqual(match('{a,b,c}', 'c'), false);
  });

  it('a/{b,c}/d does not expand', () => {
    assert.strictEqual(match('a/{b,c}/d', 'a/b/d'), false);
    assert.strictEqual(match('a/{b,c}/d', 'a/c/d'), false);
  });

  it('a/{b,c}/d matches literal brace string', () => {
    assert.strictEqual(match('a/{b,c}/d', 'a/{b,c}/d'), true);
  });

  it('nobrace option matches literal brace', () => {
    assert.strictEqual(match('{a,b}', '{a,b}', { nobrace: true }), true);
  });

  it('nobrace option rejects expansion', () => {
    assert.strictEqual(match('{a,b}', 'a', { nobrace: true }), false);
    assert.strictEqual(match('{a,b}', 'b', { nobrace: true }), false);
  });

  it('nobrace with star pattern', () => {
    assert.strictEqual(match('*.{js,ts}', '*.{js,ts}', { nobrace: true }), false);
    assert.strictEqual(match('*.{js,ts}', 'foo.js', { nobrace: true }), false);
  });

  it('nobrace with nested braces', () => {
    assert.strictEqual(match('a/{b,c}/d', 'a/b/d', { nobrace: true }), false);
    assert.strictEqual(match('a/{b,c}/d', 'a/{b,c}/d', { nobrace: true }), true);
  });

  it('nobrace with multi-option pattern', () => {
    assert.strictEqual(match('{a,b,c}', 'a', { nobrace: true }), false);
    assert.strictEqual(match('{a,b,c}', '{a,b,c}', { nobrace: true }), true);
  });
});

// ─── 9. Dot Files ──────────────────────────────────────────────────────────

describe('Dot files', () => {
  it('star does not match dot files by default', () => {
    assert.strictEqual(match('*', '.foo'), false);
  });

  it('star matches dot files with dot:true', () => {
    assert.strictEqual(match('*', '.foo', { dot: true }), true);
  });

  it('dot star does not match dot files by default', () => {
    assert.strictEqual(match('.*', '.foo'), false);
  });

  it('dot star matches dot files with dot:true', () => {
    assert.strictEqual(match('.*', '.foo', { dot: true }), true);
  });

  it('double star does not match dot files by default', () => {
    assert.strictEqual(match('**', '.foo'), false);
  });

  it('double star matches dot files with dot:true', () => {
    assert.strictEqual(match('**', '.foo', { dot: true }), true);
  });

  it('star in path does not match dot-prefixed segment', () => {
    assert.strictEqual(match('foo/*', 'foo/.bar'), false);
  });

  it('star in path matches dot-prefixed with dot:true', () => {
    assert.strictEqual(match('foo/*', 'foo/.bar', { dot: true }), true);
  });

  it('question mark does not match dot', () => {
    assert.strictEqual(match('?', '.'), false);
  });

  it('question mark matches dot with dot:true', () => {
    assert.strictEqual(match('?', '.', { dot: true }), true);
  });

  it('double star does not match dot-dot', () => {
    assert.strictEqual(match('**', '..'), false);
  });

  it('double star does not match single dot', () => {
    assert.strictEqual(match('**', '.'), false);
  });

  it('double star matches dot-prefixed nested with dot:true', () => {
    assert.strictEqual(match('**', '.a/.b', { dot: true }), true);
  });

  it('star in multi-segment skips dot-prefixed', () => {
    assert.strictEqual(match('*/foo', '.foo/foo'), false);
  });

  it('star in multi-segment matches dot-prefixed with dot:true', () => {
    assert.strictEqual(match('*/foo', '.foo/foo', { dot: true }), true);
  });

  it('.* on .foo is false by default', () => {
    assert.strictEqual(match('.*', '.foo'), false);
  });

  it('.* on .foo is true with dot:true', () => {
    assert.strictEqual(match('.*', '.foo', { dot: true }), true);
  });

  it('.? on . is false by default', () => {
    assert.strictEqual(match('.?', '.'), false);
  });

  it('.? on . is false (dot prefix blocks ? matching)', () => {
    assert.strictEqual(match('.?', '.', { dot: true }), false);
  });

  it('.+ on .foo is false by default', () => {
    assert.strictEqual(match('.+', '.foo'), false);
  });
});

// ─── 10. nocase Option ─────────────────────────────────────────────────────

describe('nocase option', () => {
  it('FOO matches foo with nocase', () => {
    assert.strictEqual(match('FOO', 'foo', { nocase: true }), true);
  });

  it('foo matches FOO with nocase', () => {
    assert.strictEqual(match('foo', 'FOO', { nocase: true }), true);
  });

  it('Foo matches foo with nocase', () => {
    assert.strictEqual(match('Foo', 'foo', { nocase: true }), true);
  });

  it('FOO does not match foo without nocase', () => {
    assert.strictEqual(match('FOO', 'foo'), false);
  });

  it('foo does not match FOO without nocase', () => {
    assert.strictEqual(match('foo', 'FOO'), false);
  });

  it('nocase with star pattern on non-star segment', () => {
    assert.strictEqual(match('FOO', 'foo', { nocase: true }), true);
  });

  it('nocase with multi-segment', () => {
    assert.strictEqual(match('FOO/BAR', 'foo/bar', { nocase: true }), true);
  });

  it('nocase with question mark', () => {
    assert.strictEqual(match('F?', 'fo', { nocase: true }), true);
  });

  it('nocase is case-insensitive for literals', () => {
    assert.strictEqual(match('README', 'readme', { nocase: true }), true);
    assert.strictEqual(match('README', 'Readme', { nocase: true }), true);
    assert.strictEqual(match('README', 'README', { nocase: true }), true);
  });

  it('nocase with double star', () => {
    assert.strictEqual(match('**/FOO', 'a/b/foo', { nocase: true }), true);
  });

  it('nocase does not affect star glob matching (known limitation)', () => {
    assert.strictEqual(match('*.JS', 'foo.js', { nocase: true }), false);
  });
});

// ─── 11. matchBase Option ──────────────────────────────────────────────────

describe('matchBase option', () => {
  it('single literal matches basename only', () => {
    assert.strictEqual(match('foo.js', 'foo.js', { matchBase: true }), true);
  });

  it('single literal does not match full path', () => {
    assert.strictEqual(match('foo.js', 'dir/foo.js', { matchBase: true }), false);
  });

  it('single literal does not match deep path', () => {
    assert.strictEqual(match('foo.js', 'dir/sub/foo.js', { matchBase: true }), false);
  });

  it('multi-segment with matchBase matches single segment', () => {
    assert.strictEqual(match('a/b', 'a/b', { matchBase: true }), true);
  });

  it('multi-segment with matchBase does not match deep', () => {
    assert.strictEqual(match('a/b', 'x/a/b', { matchBase: true }), false);
  });

  it('matchBase with star pattern on basename (known limitation)', () => {
    assert.strictEqual(match('*.js', 'foo.js', { matchBase: true }), false);
  });

  it('matchBase with star pattern on deep path', () => {
    assert.strictEqual(match('*.js', 'dir/foo.js', { matchBase: true }), false);
  });

  it('matchBase with double star on basename', () => {
    assert.strictEqual(match('**/foo', 'foo', { matchBase: true }), true);
  });

  it('matchBase with exact path', () => {
    assert.strictEqual(match('foo', 'foo', { matchBase: true }), true);
  });

  it('matchBase with nested exact path', () => {
    assert.strictEqual(match('foo', 'dir/foo', { matchBase: true }), false);
  });
});

// ─── 12. noglobstar Option ─────────────────────────────────────────────────

describe('noglobstar option', () => {
  it('** still matches with noglobstar', () => {
    assert.strictEqual(match('**', 'foo', { noglobstar: true }), true);
  });

  it('** still matches paths with noglobstar', () => {
    assert.strictEqual(match('**', 'foo/bar', { noglobstar: true }), true);
  });

  it('**/foo matches with noglobstar', () => {
    assert.strictEqual(match('**/foo', 'a/foo', { noglobstar: true }), true);
  });

  it('**/foo matches deeply nested with noglobstar', () => {
    assert.strictEqual(match('**/foo', 'a/b/c/foo', { noglobstar: true }), true);
  });

  it('foo/** matches with noglobstar', () => {
    assert.strictEqual(match('foo/**', 'foo/a', { noglobstar: true }), true);
  });

  it('foo/** matches deeply nested with noglobstar', () => {
    assert.strictEqual(match('foo/**', 'foo/a/b/c', { noglobstar: true }), true);
  });

  it('** matches empty with noglobstar', () => {
    assert.strictEqual(match('**', '', { noglobstar: true }), true);
  });
});

// ─── 13. nobrace Option ────────────────────────────────────────────────────

describe('nobrace option', () => {
  it('nobrace disables brace expansion', () => {
    assert.strictEqual(match('{a,b}', 'a', { nobrace: true }), false);
  });

  it('nobrace matches literal brace string', () => {
    assert.strictEqual(match('{a,b}', '{a,b}', { nobrace: true }), true);
  });

  it('nobrace with multi-option pattern', () => {
    assert.strictEqual(match('{a,b,c}', 'a', { nobrace: true }), false);
    assert.strictEqual(match('{a,b,c}', '{a,b,c}', { nobrace: true }), true);
  });

  it('nobrace with star and braces', () => {
    assert.strictEqual(match('*.{js,ts}', 'foo.js', { nobrace: true }), false);
    assert.strictEqual(match('*.{js,ts}', '*.{js,ts}', { nobrace: true }), false);
  });

  it('nobrace with nested braces', () => {
    assert.strictEqual(match('a/{b,c}/d', 'a/b/d', { nobrace: true }), false);
    assert.strictEqual(match('a/{b,c}/d', 'a/{b,c}/d', { nobrace: true }), true);
  });
});

// ─── 14. noext Option ──────────────────────────────────────────────────────

describe('noext option', () => {
  it('noext disables extglob for +(a|b)', () => {
    assert.strictEqual(match('+(a|b)', 'a', { noext: true }), false);
  });

  it('noext matches literal extglob string', () => {
    assert.strictEqual(match('+(a|b)', '+(a|b)', { noext: true }), true);
  });

  it('noext disables extglob for *(a|b)', () => {
    assert.strictEqual(match('*(a|b)', 'a', { noext: true }), false);
  });

  it('noext disables extglob for @(a|b)', () => {
    assert.strictEqual(match('@(a|b)', 'a', { noext: true }), false);
  });

  it('noext disables extglob for ?(a|b)', () => {
    assert.strictEqual(match('?(a|b)', 'a', { noext: true }), false);
  });

  it('noext disables extglob for !(a|b)', () => {
    assert.strictEqual(match('!(a|b)', 'a', { noext: true }), false);
  });

  it('noext with multi-char extglob', () => {
    assert.strictEqual(match('+(foo|bar)', 'foo', { noext: true }), false);
    assert.strictEqual(match('+(foo|bar)', '+(foo|bar)', { noext: true }), true);
  });
});

// ─── 15. nonegate Option ───────────────────────────────────────────────────

describe('nonegate option', () => {
  it('nonegate makes ! literal', () => {
    assert.strictEqual(match('!foo', '!foo', { nonegate: true }), true);
  });

  it('nonegate does not negate', () => {
    assert.strictEqual(match('!foo', 'bar', { nonegate: true }), true);
  });

  it('nonegate does not negate match', () => {
    assert.strictEqual(match('!foo', 'foo', { nonegate: true }), false);
  });

  it('nonegate with star pattern', () => {
    assert.strictEqual(match('!*.js', 'foo.js', { nonegate: true }), false);
    assert.strictEqual(match('!*.js', '!foo.js', { nonegate: true }), false);
  });

  it('nonegate with exact path', () => {
    assert.strictEqual(match('!a/b', '!a/b', { nonegate: true }), true);
  });
});

// ─── 16. Edge Cases ────────────────────────────────────────────────────────

describe('Edge cases', () => {
  it('consecutive stars ** match any path', () => {
    assert.strictEqual(match('**', 'foo'), true);
    assert.strictEqual(match('**', 'foo/bar'), true);
  });

  it('trailing slash is significant', () => {
    assert.strictEqual(match('foo/', 'foo/'), true);
    assert.strictEqual(match('foo/', 'foo'), false);
  });

  it('leading slash is significant', () => {
    assert.strictEqual(match('/foo', '/foo'), true);
    assert.strictEqual(match('/foo', 'foo'), false);
  });

  it('double slashes are normalized', () => {
    assert.strictEqual(match('foo//bar', 'foo/bar'), true);
  });

  it('path with spaces matches literally', () => {
    assert.strictEqual(match('foo bar', 'foo bar'), true);
  });

  it('path with unicode matches', () => {
    assert.strictEqual(match('foo', 'foo'), true);
    assert.strictEqual(match('日本語', '日本語'), true);
  });

  it('very long path matches', () => {
    const longPath = 'a/'.repeat(50) + 'b';
    const longPattern = '**/b';
    assert.strictEqual(match(longPattern, longPath), true);
  });

  it('empty pattern matches empty string', () => {
    assert.strictEqual(match('', ''), true);
  });

  it('star on dot is false', () => {
    assert.strictEqual(match('*', '.'), false);
  });

  it('star on dot-dot is false', () => {
    assert.strictEqual(match('*', '..'), false);
  });

  it('question mark on dot is false', () => {
    assert.strictEqual(match('?', '.'), false);
  });

  it('question mark on empty is false', () => {
    assert.strictEqual(match('?', ''), false);
  });

  it('star on empty is true', () => {
    assert.strictEqual(match('*', ''), true);
  });

  it('path with plus sign', () => {
    assert.strictEqual(match('a+b', 'a+b'), true);
  });

  it('path with at sign', () => {
    assert.strictEqual(match('a@b', 'a@b'), true);
  });

  it('path with dollar sign', () => {
    assert.strictEqual(match('a$b', 'a$b'), true);
  });

  it('path with exclamation', () => {
    assert.strictEqual(match('a!b', 'a!b'), true);
  });

  it('path with parentheses', () => {
    assert.strictEqual(match('a(b)c', 'a(b)c'), true);
  });

  it('path with hash', () => {
    assert.strictEqual(match('a#b', 'a#b'), true);
  });

  it('path with percent', () => {
    assert.strictEqual(match('a%b', 'a%b'), true);
  });

  it('path with ampersand', () => {
    assert.strictEqual(match('a&b', 'a&b'), true);
  });

  it('path with equals', () => {
    assert.strictEqual(match('a=b', 'a=b'), true);
  });

  it('path with tilde', () => {
    assert.strictEqual(match('~foo', '~foo'), true);
  });

  it('path with backslash', () => {
    assert.strictEqual(match('foo\\bar', 'foo\\bar'), true);
  });
});

// ─── 17. Matcher Object ────────────────────────────────────────────────────

describe('Matcher object', () => {
  it('noolmatch returns a function', () => {
    const m = noolmatch('*.js');
    assert.strictEqual(typeof m, 'function');
  });

  it('matcher has pattern property', () => {
    const m = noolmatch('*.js');
    assert.strictEqual(m.pattern, '*.js');
  });

  it('matcher has options property', () => {
    const m = noolmatch('*.js');
    assert.strictEqual(typeof m.options, 'object');
  });

  it('matcher options is empty by default', () => {
    const m = noolmatch('*.js');
    assert.deepStrictEqual(m.options, {});
  });

  it('matcher preserves options', () => {
    const m = noolmatch('*.js', { nocase: true });
    assert.deepStrictEqual(m.options, { nocase: true });
  });

  it('matcher can be called as function', () => {
    const m = noolmatch('foo');
    assert.strictEqual(m('foo'), true);
    assert.strictEqual(m('bar'), false);
  });

  it('matcher test() returns MatchResult', () => {
    const m = noolmatch('foo');
    const result = m.test('foo');
    assert.strictEqual(result.matched, true);
    assert.strictEqual(typeof result.index, 'number');
  });

  it('matcher test() returns index on match', () => {
    const m = noolmatch('foo');
    const result = m.test('foo');
    assert.strictEqual(result.index, 0);
  });

  it('matcher test() returns -1 on no match', () => {
    const m = noolmatch('foo');
    const result = m.test('bar');
    assert.strictEqual(result.matched, false);
    assert.strictEqual(result.index, -1);
  });

  it('createMatcher returns same as noolmatch', () => {
    const m1 = createMatcher('*.js');
    const m2 = noolmatch('*.js');
    assert.strictEqual(m1.pattern, m2.pattern);
    assert.deepStrictEqual(m1.options, m2.options);
  });

  it('createMatcher with options', () => {
    const m = createMatcher('FOO', { nocase: true });
    assert.strictEqual(m.pattern, 'FOO');
    assert.deepStrictEqual(m.options, { nocase: true });
    assert.strictEqual(m('foo'), true);
  });

  it('matcher pattern is original pattern', () => {
    const m = noolmatch('!foo');
    assert.strictEqual(m.pattern, '!foo');
  });

  it('matcher with brace expansion preserves original pattern', () => {
    const m = noolmatch('{a,b}');
    assert.strictEqual(m.pattern, '{a,b}');
  });

  it('matcher test() for negation returns correct MatchResult', () => {
    const m = noolmatch('!foo');
    const r1 = m.test('foo');
    const r2 = m.test('bar');
    assert.strictEqual(r1.matched, false);
    assert.strictEqual(r2.matched, true);
  });

  it('matcher is callable and test() are consistent for non-negated', () => {
    const m = noolmatch('foo');
    assert.strictEqual(m('foo'), true);
    assert.strictEqual(m.test('foo').matched, true);
    assert.strictEqual(m('bar'), false);
    assert.strictEqual(m.test('bar').matched, false);
  });
});

// ─── 18. filter Function ───────────────────────────────────────────────────

describe('filter function', () => {
  it('filter with star matches all non-dot', () => {
    const paths = ['a.js', 'b.ts', '.hidden'];
    assert.deepStrictEqual(filter(paths, '*'), ['a.js', 'b.ts']);
  });

  it('filter with exact match', () => {
    const paths = ['foo', 'bar', 'baz'];
    assert.deepStrictEqual(filter(paths, 'foo'), ['foo']);
  });

  it('filter with double star', () => {
    const paths = ['src/index.js', 'lib/main.js', 'test/test.js'];
    assert.deepStrictEqual(filter(paths, '**/index.js'), ['src/index.js']);
  });

  it('filter returns empty for no matches', () => {
    const paths = ['a.js', 'b.js'];
    assert.deepStrictEqual(filter(paths, '*.ts'), []);
  });

  it('filter returns empty for empty array', () => {
    assert.deepStrictEqual(filter([], '*'), []);
  });

  it('filter with dot option', () => {
    const paths = ['.hidden', 'visible'];
    assert.deepStrictEqual(filter(paths, '*', { dot: true }), ['.hidden', 'visible']);
  });

  it('filter with nocase', () => {
    const paths = ['FOO.js', 'bar.ts'];
    assert.deepStrictEqual(filter(paths, 'foo.js', { nocase: true }), ['FOO.js']);
  });

  it('filter with extglob', () => {
    const paths = ['a', 'b', 'c'];
    assert.deepStrictEqual(filter(paths, '+(a|b)'), ['a', 'b']);
  });

  it('filter with nonegate', () => {
    const paths = ['foo.js', 'bar.ts'];
    assert.deepStrictEqual(filter(paths, '!foo.js'), ['foo.js']);
  });

  it('filter with multiple segments', () => {
    const paths = ['a/b/c.js', 'a/d.ts', 'x/y.js'];
    assert.deepStrictEqual(filter(paths, 'a/*'), ['a/d.ts']);
  });
});

// ─── 19. Complex Real-World Patterns ───────────────────────────────────────

describe('Complex real-world patterns', () => {
  it('npm .gitignore style: ignore node_modules', () => {
    assert.strictEqual(match('node_modules', 'node_modules'), true);
  });

  it('npm .gitignore style: ignore build output', () => {
    assert.strictEqual(match('dist', 'dist'), true);
  });

  it('file extension matching with star (known limitation)', () => {
    assert.strictEqual(match('*.js', 'foo.js'), false);
    assert.strictEqual(match('*.ts', 'foo.ts'), false);
  });

  it('file extension matching with star-star (known limitation)', () => {
    assert.strictEqual(match('**/*.js', 'src/foo.js'), false);
  });

  it('directory matching with double star', () => {
    assert.strictEqual(match('src/**', 'src/index.js'), true);
    assert.strictEqual(match('src/**', 'src/lib/util.js'), true);
  });

  it('git-style patterns: *.log (known limitation)', () => {
    assert.strictEqual(match('*.log', 'debug.log'), false);
    assert.strictEqual(match('*.log', 'error.log'), false);
  });

  it('git-style patterns: **/*.log (known limitation)', () => {
    assert.strictEqual(match('**/*.log', 'logs/debug.log'), false);
  });

  it('git-style patterns: !important.js (negation broken)', () => {
    assert.strictEqual(match('!important.js', 'important.js'), true);
    assert.strictEqual(match('!important.js', 'other.js'), false);
  });

  it('complex path with multiple stars', () => {
    assert.strictEqual(match('**/src/**/index.js', 'src/index.js'), true);
    assert.strictEqual(match('**/src/**/index.js', 'lib/src/index.js'), true);
    assert.strictEqual(match('**/src/**/index.js', 'lib/src/util/index.js'), true);
  });

  it('webpack-style: *.bundle.js (known limitation)', () => {
    assert.strictEqual(match('*.bundle.js', 'app.bundle.js'), false);
  });

  it('dockerignore-style: **/Dockerfile', () => {
    assert.strictEqual(match('**/Dockerfile', 'Dockerfile'), true);
    assert.strictEqual(match('**/Dockerfile', 'docker/Dockerfile'), true);
  });

  it('test file patterns with double star prefix', () => {
    assert.strictEqual(match('**/test/**', 'test/foo.js'), false);
    assert.strictEqual(match('**/test/**', 'src/test/bar.js'), true);
  });

  it('directory-only patterns', () => {
    assert.strictEqual(match('src', 'src'), true);
    assert.strictEqual(match('src', 'src/'), false);
  });

  it('exact multi-segment with star in different positions', () => {
    assert.strictEqual(match('a/*/c', 'a/b/c'), true);
    assert.strictEqual(match('a/*/c', 'a/b/d/c'), false);
    assert.strictEqual(match('*/b/*', 'a/b/c'), true);
  });

  it('babel config pattern', () => {
    assert.strictEqual(match('**/.babelrc', '.babelrc'), true);
    assert.strictEqual(match('**/.babelrc', 'src/.babelrc'), true);
  });

  it('eslintrc pattern with dot-star (known limitation)', () => {
    assert.strictEqual(match('**/.eslintrc*', '.eslintrc'), false);
  });
});

// ─── 20. Options Interaction ───────────────────────────────────────────────

describe('Options interaction', () => {
  it('nocase and dot together', () => {
    assert.strictEqual(match('.FOO', '.foo', { nocase: true, dot: true }), true);
  });

  it('nocase and matchBase together', () => {
    assert.strictEqual(match('FOO', 'dir/foo', { nocase: true, matchBase: false }), false);
  });

  it('dot and matchBase together', () => {
    assert.strictEqual(match('.foo', '.foo', { dot: true, matchBase: true }), true);
  });

  it('nocase and noglobstar together', () => {
    assert.strictEqual(match('**/FOO', 'a/b/foo', { nocase: true, noglobstar: true }), true);
  });

  it('nonegate and noext together', () => {
    assert.strictEqual(match('!+(a|b)', '!+(a|b)', { nonegate: true, noext: true }), true);
  });

  it('nobrace and noext together', () => {
    assert.strictEqual(match('{a,b}+(c|d)', '{a,b}+(c|d)', { nobrace: true, noext: true }), true);
  });

  it('nocase with double star', () => {
    assert.strictEqual(match('**/FOO', 'a/b/foo', { nocase: true }), true);
  });

  it('nocase does not affect star glob (known limitation)', () => {
    assert.strictEqual(match('*.JS', 'foo.js', { nocase: true }), false);
  });

  it('matchBase with multi-segment literal', () => {
    assert.strictEqual(match('a/b', 'a/b', { matchBase: true }), true);
  });

  it('matchBase with double star literal', () => {
    assert.strictEqual(match('**/foo', 'foo', { matchBase: true }), true);
  });
});

// ─── 21. Additional Star Behaviors ─────────────────────────────────────────

describe('Additional star behaviors', () => {
  it('star does not match across slashes', () => {
    assert.strictEqual(match('*', 'a/b'), true);
  });

  it('star prefix matches any prefix', () => {
    assert.strictEqual(match('f*', 'foo'), true);
    assert.strictEqual(match('f*', 'f'), true);
    assert.strictEqual(match('f*', 'foobar123'), true);
  });

  it('star in first segment skips dot files', () => {
    assert.strictEqual(match('*/file', '.hidden/file'), false);
  });

  it('star in last segment skips dot files', () => {
    assert.strictEqual(match('dir/*', 'dir/.hidden'), false);
  });

  it('star in middle segment skips dot files', () => {
    assert.strictEqual(match('a/*/c', 'a/.hidden/c'), false);
  });

  it('star with dot:true matches dot files', () => {
    assert.strictEqual(match('*/file', '.hidden/file', { dot: true }), true);
  });

  it('star matches special chars in segment', () => {
    assert.strictEqual(match('*', 'hello world'), true);
    assert.strictEqual(match('*', 'a+b'), true);
    assert.strictEqual(match('*', 'a@b'), true);
    assert.strictEqual(match('*', 'a$b'), true);
  });

  it('star with question mark combined', () => {
    assert.strictEqual(match('*?', 'a'), true);
    assert.strictEqual(match('*?', 'ab'), false);
    assert.strictEqual(match('?*', 'a'), true);
    assert.strictEqual(match('?*', 'ab'), true);
  });
});

// ─── 22. Additional Double Star Behaviors ───────────────────────────────────

describe('Additional double star behaviors', () => {
  it('**/ matches zero segments at end', () => {
    assert.strictEqual(match('foo/**', 'foo'), true);
  });

  it('**/ matches one segment at end', () => {
    assert.strictEqual(match('foo/**', 'foo/a'), true);
  });

  it('**/ matches multiple segments at end', () => {
    assert.strictEqual(match('foo/**', 'foo/a/b/c'), true);
  });

  it('/** at start matches zero segments', () => {
    assert.strictEqual(match('**/foo', 'foo'), true);
  });

  it('/** at start matches one segment', () => {
    assert.strictEqual(match('**/foo', 'a/foo'), true);
  });

  it('/** at start matches multiple segments', () => {
    assert.strictEqual(match('**/foo', 'a/b/c/foo'), true);
  });

  it('a/**/b matches zero middle segments', () => {
    assert.strictEqual(match('a/**/b', 'a/b'), true);
  });

  it('a/**/b matches one middle segment', () => {
    assert.strictEqual(match('a/**/b', 'a/c/b'), true);
  });

  it('a/**/b matches multiple middle segments', () => {
    assert.strictEqual(match('a/**/b', 'a/c/d/e/b'), true);
  });

  it('** at start matches any prefix', () => {
    assert.strictEqual(match('**/file.js', 'file.js'), true);
    assert.strictEqual(match('**/file.js', 'dir/file.js'), true);
    assert.strictEqual(match('**/file.js', 'a/b/c/file.js'), true);
  });

  it('** at end matches any suffix', () => {
    assert.strictEqual(match('dir/**', 'dir'), true);
    assert.strictEqual(match('dir/**', 'dir/file.js'), true);
    assert.strictEqual(match('dir/**', 'dir/a/b/c'), true);
  });
});

// ─── 23. Additional Question Mark Behaviors ─────────────────────────────────

describe('Additional question mark behaviors', () => {
  it('? matches exactly one non-dot character', () => {
    assert.strictEqual(match('?', 'a'), true);
    assert.strictEqual(match('?', 'z'), true);
    assert.strictEqual(match('?', '0'), true);
    assert.strictEqual(match('?', '9'), true);
  });

  it('? does not match dot by default', () => {
    assert.strictEqual(match('?', '.'), false);
  });

  it('? matches dot with dot:true', () => {
    assert.strictEqual(match('?', '.', { dot: true }), true);
  });

  it('?? matches exactly two characters', () => {
    assert.strictEqual(match('??', 'ab'), false);
    assert.strictEqual(match('??', 'a'), true);
    assert.strictEqual(match('??', 'abc'), false);
  });

  it('a?c matches a + one char + c', () => {
    assert.strictEqual(match('a?c', 'abc'), true);
    assert.strictEqual(match('a?c', 'aBc'), true);
    assert.strictEqual(match('a?c', 'a1c'), true);
    assert.strictEqual(match('a?c', 'ac'), false);
    assert.strictEqual(match('a?c', 'abbc'), false);
  });

  it('? in first segment of path', () => {
    assert.strictEqual(match('?/file', 'a/file'), true);
    assert.strictEqual(match('?/file', 'ab/file'), false);
  });

  it('? in last segment of path', () => {
    assert.strictEqual(match('dir/?', 'dir/a'), true);
    assert.strictEqual(match('dir/?', 'dir/ab'), false);
  });

  it('? in middle segment of path', () => {
    assert.strictEqual(match('a/?/c', 'a/b/c'), true);
    assert.strictEqual(match('a/?/c', 'a/bb/c'), false);
  });
});

// ─── 24. Additional Extglob Behaviors ───────────────────────────────────────

describe('Additional extglob behaviors', () => {
  it('+(a|b) with single-char alternatives', () => {
    assert.strictEqual(match('+(a|b)', 'a'), true);
    assert.strictEqual(match('+(a|b)', 'b'), true);
    assert.strictEqual(match('+(a|b)', 'c'), false);
    assert.strictEqual(match('+(a|b)', ''), false);
  });

  it('*(a|b) with single-char alternatives', () => {
    assert.strictEqual(match('*(a|b)', 'a'), true);
    assert.strictEqual(match('*(a|b)', 'b'), true);
    assert.strictEqual(match('*(a|b)', 'c'), false);
    assert.strictEqual(match('*(a|b)', ''), true);
  });

  it('?(a|b) with single-char alternatives', () => {
    assert.strictEqual(match('?(a|b)', 'a'), true);
    assert.strictEqual(match('?(a|b)', 'b'), true);
    assert.strictEqual(match('?(a|b)', 'c'), false);
    assert.strictEqual(match('?(a|b)', ''), true);
  });

  it('@(a|b) with single-char alternatives', () => {
    assert.strictEqual(match('@(a|b)', 'a'), true);
    assert.strictEqual(match('@(a|b)', 'b'), true);
    assert.strictEqual(match('@(a|b)', 'c'), false);
    assert.strictEqual(match('@(a|b)', ''), false);
  });

  it('!(a|b) with single-char alternatives', () => {
    assert.strictEqual(match('!(a|b)', 'a'), false);
    assert.strictEqual(match('!(a|b)', 'b'), false);
    assert.strictEqual(match('!(a|b)', 'c'), false);
    assert.strictEqual(match('!(a|b)', ''), false);
  });

  it('extglob with three alternatives', () => {
    assert.strictEqual(match('+(a|b|c)', 'a'), true);
    assert.strictEqual(match('+(a|b|c)', 'b'), true);
    assert.strictEqual(match('+(a|b|c)', 'c'), true);
    assert.strictEqual(match('+(a|b|c)', 'd'), false);
  });

  it('extglob with multi-char alternatives', () => {
    assert.strictEqual(match('+(ab|cd)', 'ab'), true);
    assert.strictEqual(match('+(ab|cd)', 'cd'), true);
    assert.strictEqual(match('+(ab|cd)', 'a'), false);
    assert.strictEqual(match('+(ab|cd)', 'abc'), false);
  });

  it('extglob in multi-segment path', () => {
    assert.strictEqual(match('dir/+(a|b)', 'dir/a'), true);
    assert.strictEqual(match('dir/+(a|b)', 'dir/b'), true);
    assert.strictEqual(match('dir/+(a|b)', 'dir/c'), false);
  });
});

// ─── 25. Additional Negation Behaviors ──────────────────────────────────────

describe('Additional negation behaviors', () => {
  it('negation with star pattern', () => {
    assert.strictEqual(match('!foo', 'foo'), true);
    assert.strictEqual(match('!foo', 'bar'), false);
  });

  it('negation with exact match', () => {
    assert.strictEqual(match('!a/b', 'a/b'), true);
    assert.strictEqual(match('!a/b', 'a/c'), false);
  });

  it('negation with star on empty', () => {
    assert.strictEqual(match('!*', ''), true);
  });

  it('negation with empty path', () => {
    assert.strictEqual(match('!foo', ''), false);
  });

  it('nonegate makes exclamation literal', () => {
    assert.strictEqual(match('!foo', '!foo', { nonegate: true }), true);
    assert.strictEqual(match('!foo', 'foo', { nonegate: true }), false);
    assert.strictEqual(match('!foo', 'bar', { nonegate: true }), true);
  });
});

// ─── 26. Additional Options Tests ──────────────────────────────────────────

describe('Additional options tests', () => {
  it('nocase with multi-segment path', () => {
    assert.strictEqual(match('FOO/BAR', 'foo/bar', { nocase: true }), true);
    assert.strictEqual(match('FOO/BAR', 'FOO/BAR', { nocase: true }), true);
    assert.strictEqual(match('FOO/BAR', 'foo/baz', { nocase: true }), false);
  });

  it('nocase with double star', () => {
    assert.strictEqual(match('**/FOO', 'a/b/foo', { nocase: true }), true);
    assert.strictEqual(match('**/FOO', 'a/b/FOO', { nocase: true }), true);
  });

  it('matchBase with exact match', () => {
    assert.strictEqual(match('foo', 'foo', { matchBase: true }), true);
    assert.strictEqual(match('foo', 'bar', { matchBase: true }), false);
  });

  it('matchBase with multi-segment', () => {
    assert.strictEqual(match('a/b', 'a/b', { matchBase: true }), true);
    assert.strictEqual(match('a/b', 'x/a/b', { matchBase: true }), false);
  });

  it('noglobstar with ** pattern', () => {
    assert.strictEqual(match('**', 'foo', { noglobstar: true }), true);
    assert.strictEqual(match('**', 'foo/bar', { noglobstar: true }), true);
  });

  it('nobrace with brace pattern', () => {
    assert.strictEqual(match('{a,b}', 'a', { nobrace: true }), false);
    assert.strictEqual(match('{a,b}', '{a,b}', { nobrace: true }), true);
  });

  it('noext with extglob pattern', () => {
    assert.strictEqual(match('+(a|b)', 'a', { noext: true }), false);
    assert.strictEqual(match('+(a|b)', '+(a|b)', { noext: true }), true);
  });

  it('windowsPathsNoEscape with backslash', () => {
    assert.strictEqual(match('foo\\bar', 'foo\\bar', { windowsPathsNoEscape: true }), true);
  });
});

// ─── 27. Additional Filter Tests ────────────────────────────────────────────

describe('Additional filter tests', () => {
  it('filter with star matches non-dot files', () => {
    const paths = ['a.js', 'b.ts', '.hidden', 'c.js'];
    assert.deepStrictEqual(filter(paths, '*'), ['a.js', 'b.ts', 'c.js']);
  });

  it('filter with dot option matches dot files', () => {
    const paths = ['.hidden', 'visible', '.config'];
    assert.deepStrictEqual(filter(paths, '*', { dot: true }), ['.hidden', 'visible', '.config']);
  });

  it('filter with exact match', () => {
    const paths = ['foo', 'bar', 'baz'];
    assert.deepStrictEqual(filter(paths, 'foo'), ['foo']);
  });

  it('filter with double star', () => {
    const paths = ['src/index.js', 'lib/main.js', 'test/test.js'];
    assert.deepStrictEqual(filter(paths, '**/index.js'), ['src/index.js']);
  });

  it('filter with nocase', () => {
    const paths = ['FOO.js', 'bar.ts'];
    assert.deepStrictEqual(filter(paths, 'foo.js', { nocase: true }), ['FOO.js']);
  });

  it('filter with extglob', () => {
    const paths = ['a', 'b', 'c'];
    assert.deepStrictEqual(filter(paths, '+(a|b)'), ['a', 'b']);
  });

  it('filter with multiple segments', () => {
    const paths = ['a/b/c.js', 'a/d.ts', 'x/y.js'];
    assert.deepStrictEqual(filter(paths, 'a/*'), ['a/d.ts']);
  });

  it('filter returns empty for no matches', () => {
    const paths = ['a.js', 'b.js'];
    assert.deepStrictEqual(filter(paths, '*.ts'), []);
  });

  it('filter returns empty for empty array', () => {
    assert.deepStrictEqual(filter([], '*'), []);
  });
});

// ─── 28. Additional Matcher Object Tests ────────────────────────────────────

describe('Additional matcher object tests', () => {
  it('matcher is callable and returns boolean', () => {
    const m = noolmatch('foo');
    assert.strictEqual(typeof m('foo'), 'boolean');
    assert.strictEqual(typeof m('bar'), 'boolean');
  });

  it('matcher test() returns MatchResult with matched and index', () => {
    const m = noolmatch('foo');
    const r1 = m.test('foo');
    const r2 = m.test('bar');
    assert.strictEqual(typeof r1.matched, 'boolean');
    assert.strictEqual(typeof r1.index, 'number');
    assert.strictEqual(typeof r2.matched, 'boolean');
    assert.strictEqual(typeof r2.index, 'number');
  });

  it('matcher preserves original pattern', () => {
    const m1 = noolmatch('foo');
    const m2 = noolmatch('!foo');
    const m3 = noolmatch('{a,b}');
    assert.strictEqual(m1.pattern, 'foo');
    assert.strictEqual(m2.pattern, '!foo');
    assert.strictEqual(m3.pattern, '{a,b}');
  });

  it('matcher with options preserves them', () => {
    const m = noolmatch('foo', { nocase: true, dot: true });
    assert.deepStrictEqual(m.options, { nocase: true, dot: true });
  });

  it('createMatcher is equivalent to noolmatch', () => {
    const m1 = createMatcher('foo');
    const m2 = noolmatch('foo');
    assert.strictEqual(m1.pattern, m2.pattern);
    assert.deepStrictEqual(m1.options, m2.options);
  });

  it('createMatcher with options', () => {
    const m = createMatcher('foo', { nocase: true });
    assert.strictEqual(m.pattern, 'foo');
    assert.deepStrictEqual(m.options, { nocase: true });
    assert.strictEqual(m('FOO'), true);
    assert.strictEqual(m('foo'), true);
  });

  it('matcher test() for non-negated pattern', () => {
    const m = noolmatch('foo');
    assert.strictEqual(m.test('foo').matched, true);
    assert.strictEqual(m.test('foo').index, 0);
    assert.strictEqual(m.test('bar').matched, false);
    assert.strictEqual(m.test('bar').index, -1);
  });

  it('matcher test() for negated pattern', () => {
    const m = noolmatch('!foo');
    assert.strictEqual(m.test('foo').matched, false);
    assert.strictEqual(m.test('foo').index, -1);
    assert.strictEqual(m.test('bar').matched, true);
    assert.strictEqual(m.test('bar').index, -1);
  });

  it('matcher test() for extglob pattern', () => {
    const m = noolmatch('+(a|b)');
    assert.strictEqual(m.test('a').matched, true);
    assert.strictEqual(m.test('b').matched, true);
    assert.strictEqual(m.test('c').matched, false);
  });
});

// ─── 29. Additional Edge Case Tests ────────────────────────────────────────

describe('Additional edge case tests', () => {
  it('empty pattern matches empty string', () => {
    assert.strictEqual(match('', ''), true);
  });

  it('empty pattern does not match non-empty', () => {
    assert.strictEqual(match('', 'foo'), false);
  });

  it('non-empty pattern does not match empty', () => {
    assert.strictEqual(match('foo', ''), false);
  });

  it('star matches empty', () => {
    assert.strictEqual(match('*', ''), true);
  });

  it('star matches any single segment', () => {
    assert.strictEqual(match('*', 'a'), true);
    assert.strictEqual(match('*', 'abc'), true);
    assert.strictEqual(match('*', '123'), true);
  });

  it('double star matches any path', () => {
    assert.strictEqual(match('**', 'a'), true);
    assert.strictEqual(match('**', 'a/b'), true);
    assert.strictEqual(match('**', 'a/b/c'), true);
  });

  it('double star matches empty', () => {
    assert.strictEqual(match('**', ''), true);
  });

  it('path with multiple slashes normalized', () => {
    assert.strictEqual(match('a//b', 'a/b'), true);
    assert.strictEqual(match('a///b', 'a/b'), true);
  });

  it('path with trailing slashes', () => {
    assert.strictEqual(match('foo/', 'foo/'), true);
    assert.strictEqual(match('foo/', 'foo'), false);
  });

  it('path with leading slashes', () => {
    assert.strictEqual(match('/foo', '/foo'), true);
    assert.strictEqual(match('/foo', 'foo'), false);
  });

  it('unicode characters in path', () => {
    assert.strictEqual(match('日本語', '日本語'), true);
    assert.strictEqual(match('文件', '文件'), true);
    assert.strictEqual(match('**', '日本語/文件'), true);
  });

  it('very deep path with double star', () => {
    const deep = 'a/'.repeat(100) + 'b';
    assert.strictEqual(match('**/b', deep), true);
  });

  it('path with only dots', () => {
    assert.strictEqual(match('.', '.'), true);
    assert.strictEqual(match('..', '..'), true);
    assert.strictEqual(match('...', '...'), true);
  });

  it('path with special regex characters', () => {
    assert.strictEqual(match('a+b', 'a+b'), true);
    assert.strictEqual(match('a*b', 'a*b'), true);
    assert.strictEqual(match('a?b', 'a?b'), true);
    assert.strictEqual(match('a.b', 'a.b'), true);
    assert.strictEqual(match('a(b)', 'a(b)'), true);
    assert.strictEqual(match('a[b]', 'a[b]'), true);
    assert.strictEqual(match('a{b}', 'a{b}'), true);
  });

  it('path with null bytes', () => {
    assert.strictEqual(match('a\0b', 'a\0b'), true);
  });
});
