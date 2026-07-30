import { performance } from 'node:perf_hooks';
import pkg from '../dist/cjs/index.js';
const { noolmatch, match } = pkg;
import { minimatch } from 'minimatch';
import micromatch from 'micromatch';
import picomatch from 'picomatch';

const WARMUP = 500;
const ITERATIONS = 5000;

function stats(times) {
  times.sort((a, b) => a - b);
  const n = times.length;
  const mean = times.reduce((s, t) => s + t, 0) / n;
  const min = times[0];
  const max = times[n - 1];
  const variance = times.reduce((s, t) => s + (t - mean) ** 2, 0) / n;
  const stddev = Math.sqrt(variance);
  return { mean, min, max, stddev };
}

function bench(label, setup) {
  const { fn, args } = setup();

  for (let i = 0; i < WARMUP; i++) fn(...args);

  const times = new Float64Array(ITERATIONS);
  for (let i = 0; i < ITERATIONS; i++) {
    const start = performance.now();
    fn(...args);
    times[i] = (performance.now() - start) * 1000;
  }

  const s = stats(times);
  const opsPerSec = Math.round(1000000 / s.mean);
  return { label, opsPerSec, mean: s.mean, min: s.min, max: s.max, stddev: s.stddev };
}

const tests = [
  {
    name: 'Simple exact match',
    setup() {
      const p = 'foo.js';
      const target = 'foo.js';
      const nm = () => match(target, p);
      const mm = () => minimatch(target, p);
      const mc = () => micromatch.isMatch(target, p);
      const pm = picomatch(p);
      const pc = () => pm(target);
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Single star (`*.js`)',
    setup() {
      const p = '*.js';
      const targets = ['index.js', 'src/index.js', 'README.md'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Double star (`**/*.js`)',
    setup() {
      const p = '**/*.js';
      const targets = ['src/deep/nested/file.js', 'lib/utils.js', 'test.js', 'no-match.ts'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Globstar (`src/**/test`)',
    setup() {
      const p = 'src/**/test';
      const targets = ['src/test', 'src/a/b/test', 'src/a/b/c/test.js', 'lib/test'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Extglob (`+(foo|bar)`)',
    setup() {
      const p = '+(foo|bar)';
      const targets = ['foo', 'bar', 'baz', 'foobar', 'xfoo'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Brace (`*.{js,ts}`)',
    setup() {
      const p = '*.{js,ts}';
      const targets = ['index.js', 'util.ts', 'style.css', 'config.json'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Case insensitive (`*.JS` nocase)',
    setup() {
      const p = '*.JS';
      const targets = ['index.js', 'INDEX.JS', 'readme.txt'];
      const nm = () => { for (const t of targets) noolmatch(t, p, { nocase: true }); };
      const mm = () => { for (const t of targets) minimatch(t, p, { nocase: true }); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p, { nocase: true }); };
      const pm = picomatch(p, { nocase: true });
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Negation (`!*.min.js`)',
    setup() {
      const p = '!*.min.js';
      const targets = ['app.js', 'app.min.js', 'vendor.js', 'style.min.js'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Complex (`src/**/*.{js,ts}`)',
    setup() {
      const p = 'src/**/*.{js,ts}';
      const targets = [
        'src/index.js', 'src/utils.ts', 'src/deep/mod.js',
        'lib/other.ts', 'README.md', 'src/types.d.ts',
      ];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Large file list (1k)',
    setup() {
      const p = 'src/**/*.{js,ts}';
      const paths = Array.from({ length: 1000 }, (_, i) =>
        `src/${String.fromCharCode(97 + (i % 26))}/${i}/file.${i % 2 === 0 ? 'js' : 'ts'}`
      );
      const nm = () => { for (const t of paths) match(t, p); };
      const mm = () => { for (const t of paths) minimatch(t, p); };
      const mc = () => { for (const t of paths) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of paths) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'No match (fast reject)',
    setup() {
      const p = 'src/**/*.xyz';
      const targets = ['index.js', 'lib/util.ts', 'test.js', 'config.json'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
  {
    name: 'Character class (`[a-z]+.js`)',
    setup() {
      const p = '[a-z]+.js';
      const targets = ['abc.js', 'z.js', 'ABC.js', '123.js', 'hello.js'];
      const nm = () => { for (const t of targets) match(t, p); };
      const mm = () => { for (const t of targets) minimatch(t, p); };
      const mc = () => { for (const t of targets) micromatch.isMatch(t, p); };
      const pm = picomatch(p);
      const pc = () => { for (const t of targets) pm(t); };
      return { nm, mm, mc, pc };
    },
  },
];

// --- Run & output markdown ---

const results = [];

for (const test of tests) {
  const { nm, mm, mc, pc } = test.setup();
  const noolmatchResult = bench(test.name, () => ({ fn: nm, args: [] }));
  const minimatchResult = bench(test.name, () => ({ fn: mm, args: [] }));
  const micromatchResult = bench(test.name, () => ({ fn: mc, args: [] }));
  const picomatchResult = bench(test.name, () => ({ fn: pc, args: [] }));
  results.push({
    label: test.name,
    noolmatch: noolmatchResult,
    minimatch: minimatchResult,
    micromatch: micromatchResult,
    picomatch: picomatchResult,
  });
}

const lines = [];
lines.push('## Performance Report');
lines.push('');
lines.push(`> Benchmark: ${ITERATIONS.toLocaleString()} iterations per pattern (${WARMUP} warmup)`);
lines.push('');
lines.push('| Pattern | noolmatch | minimatch | micromatch | picomatch | vs minimatch | vs micromatch | vs picomatch |');
lines.push('|---------|-----------|-----------|------------|-----------|--------------|---------------|--------------|');

for (const r of results) {
  const vsMinimatch = (r.noolmatch.opsPerSec / r.minimatch.opsPerSec).toFixed(1);
  const vsMicromatch = (r.noolmatch.opsPerSec / r.micromatch.opsPerSec).toFixed(1);
  const vsPicomatch = (r.noolmatch.opsPerSec / r.picomatch.opsPerSec).toFixed(1);
  lines.push(`| ${r.label} | ${r.noolmatch.opsPerSec.toLocaleString()} | ${r.minimatch.opsPerSec.toLocaleString()} | ${r.micromatch.opsPerSec.toLocaleString()} | ${r.picomatch.opsPerSec.toLocaleString()} | **${vsMinimatch}x** | **${vsMicromatch}x** | **${vsPicomatch}x** |`);
}

const totalNoolmatch = results.reduce((s, r) => s + r.noolmatch.opsPerSec, 0);
const totalMinimatch = results.reduce((s, r) => s + r.minimatch.opsPerSec, 0);
const totalMicromatch = results.reduce((s, r) => s + r.micromatch.opsPerSec, 0);
const totalPicomatch = results.reduce((s, r) => s + r.picomatch.opsPerSec, 0);

lines.push('');
lines.push(`**Aggregate:** noolmatch ${totalNoolmatch.toLocaleString()} ops/s vs minimatch ${totalMinimatch.toLocaleString()} ops/s (**${(totalNoolmatch / totalMinimatch).toFixed(1)}x**) vs micromatch ${totalMicromatch.toLocaleString()} ops/s (**${(totalNoolmatch / totalMicromatch).toFixed(1)}x**) vs picomatch ${totalPicomatch.toLocaleString()} ops/s (**${(totalNoolmatch / totalPicomatch).toFixed(1)}x**)`);
lines.push('');

process.stdout.write(lines.join('\n') + '\n');
