import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { ensureInput, SLOW_THRESHOLD_MS } from '#lib/aoc.ts';
import { formatMs } from '#lib/format.ts';
import {
  listDays,
  listExamples,
  listParts,
  pad,
  parseSelection,
  partDir,
  readTimings,
  TIMINGS_FILE,
  type Part,
} from '#lib/paths.ts';
import { isSkipped } from '#lib/slow.ts';

/**
 * Times a solver realistically: the first call yields the answer but also pays for V8 warmup
 * (lazy compilation, regex compilation, JIT tiering), so we keep re-running it within a small
 * time budget and report the median. Slow solvers (> budget) are only run once.
 */
async function bench(solve: (input: string) => unknown, input: string) {
  const BUDGET_MS = 500;
  const MAX_RUNS = 100;
  let start = performance.now();
  const answer = String(await solve(input));
  const first = performance.now() - start;
  if (!useBenchmark || first > BUDGET_MS) return { answer, ms: first };

  const samples: number[] = [];
  const deadline = performance.now() + BUDGET_MS;
  while (samples.length < MAX_RUNS && performance.now() < deadline) {
    start = performance.now();
    await solve(input);
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return { answer, ms: samples[Math.floor(samples.length / 2)] || -1 };
}

type Row = {
  day: number;
  part: Part;
  example: string;
  answer: string;
  time: string;
  status: string;
};

const argv = process.argv.slice(2);
const useExample = argv.includes('--example');
const useBenchmark = !useExample && !argv.includes('--once');
const force = argv.includes('--force');
const { day, part } = parseSelection(argv.filter((a) => !a.startsWith('--')));

const timings = readTimings();

const days = day ? [day] : listDays();
const rows: Row[] = [];
let failed = false;
let skipped = 0;

/** What one Puzzle runs against: its Examples with --example, otherwise the Input. */
type Run = { name: string; read: () => Promise<string>; expected?: string };
const runsFor = (d: number, dir: string): Run[] =>
  useExample
    ? listExamples(dir).map(({ name, file, expected, shared }) => ({
        name: shared ? `${name} (shared)` : name,
        read: async () => readFileSync(file, 'utf8'),
        expected,
      }))
    : [{ name: 'input', read: () => ensureInput(d) }];

for (const d of days) {
  for (const p of listParts(d).filter((x) => !part || x === part)) {
    const recordedMs = timings[pad(d)]?.[p];
    if (
      isSkipped({
        recordedMs,
        thresholdMs: SLOW_THRESHOLD_MS,
        partNamed: part !== undefined,
        force,
        useExample,
      })
    ) {
      skipped++;
      console.log(
        `Day ${pad(d)} · Puzzle ${p}: ⏭️  skipped, last run took ${formatMs(recordedMs ?? 0)} (run \`pnpm solve ${d} ${p}\` or add --force)`,
      );
      continue;
    }

    const dir = partDir(d, p);
    const runs = runsFor(d, dir);
    if (runs.length === 0) {
      failed = true;
      console.error(`Day ${pad(d)} · Puzzle ${p}: ❌ no example*.txt`);
    }

    for (const run of runs) {
      const label = `Day ${pad(d)} · Puzzle ${p}${useExample ? ` · ${run.name}` : ''}`;
      try {
        const input = await run.read();
        if (input.trim() === '') throw new Error(`${run.name} is empty`);

        const { default: solve } = await import(pathToFileURL(resolve(dir, 'solution.ts')).href);
        const { answer, ms } = await bench(solve, input);

        let status = '';
        if (run.expected !== undefined) {
          const { expected } = run;
          status =
            expected === ''
              ? '❔ no expected answer'
              : answer === expected
                ? '✅'
                : `❌ expected ${expected}`;
          if (expected !== '' && answer !== expected) failed = true;
        } else {
          (timings[pad(d)] ??= {})[p] = Math.round(ms * 100) / 100;
        }
        console.log(`${label}: ${answer}  (${formatMs(ms)}) ${status}`);
        rows.push({
          day: d,
          part: p,
          example: useExample ? run.name : '',
          answer,
          time: formatMs(ms),
          status,
        });
      } catch (error) {
        failed = true;
        console.error(`${label}: ❌ ${error instanceof Error ? error.message : error}`);
      }
    }
  }
}

if (!useExample && rows.length > 0) {
  writeFileSync(TIMINGS_FILE, JSON.stringify(timings, null, 2) + '\n');
}

if (rows.length > 1) {
  const width = useExample ? Math.max(9, ...rows.map((r) => r.example.length + 2)) : 0;
  console.log(`\nDay  Puzzle  ${useExample ? 'Example'.padEnd(width) : ''}Time        Answer`);
  for (const r of rows) {
    console.log(
      `${pad(r.day)}   ${r.part}       ${r.example.padEnd(width)}${r.time.padEnd(11)} ${r.answer} ${r.status}`,
    );
  }
  const total = rows.reduce(
    (sum, r) => sum + parseFloat(r.time) * (r.time.endsWith(' s') ? 1000 : 1),
    0,
  );
  console.log(`\nTotal: ${formatMs(total)}`);
}
if (skipped > 0) {
  console.log(
    `\nSkipped ${skipped} slow Puzzle${skipped > 1 ? 's' : ''} (over ${formatMs(SLOW_THRESHOLD_MS)}); --force runs them`,
  );
}
if (rows.length === 0 && !failed && skipped === 0)
  console.log('Nothing to run. Create a Day with: pnpm init-day <day>');
process.exit(failed ? 1 : 0);
