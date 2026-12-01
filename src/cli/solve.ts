import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { ensureInput } from '#lib/aoc.ts';
import { formatMs } from '#lib/format.ts';
import {
  listDays,
  listParts,
  pad,
  parseSelection,
  partDir,
  TIMINGS_FILE,
  type Part,
} from '#lib/paths.ts';

type Timings = Record<string, Partial<Record<Part, number>>>;
type Row = { day: number; part: Part; answer: string; time: string; status: string };

const argv = process.argv.slice(2);
const useExample = argv.includes('--example');
const { day, part } = parseSelection(argv.filter((a) => !a.startsWith('--')));

const readTrim = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').trim() : '');
const timings: Timings = existsSync(TIMINGS_FILE)
  ? JSON.parse(readFileSync(TIMINGS_FILE, 'utf8'))
  : {};

const days = day ? [day] : listDays();
const rows: Row[] = [];
let failed = false;

for (const d of days) {
  for (const p of listParts(d).filter((x) => !part || x === part)) {
    const label = `Day ${pad(d)} · Puzzle ${p}`;
    try {
      const dir = partDir(d, p);
      const input = useExample
        ? readFileSync(resolve(dir, 'example.txt'), 'utf8')
        : await ensureInput(d);
      if (input.trim() === '')
        throw new Error(useExample ? 'example.txt is empty' : 'input is empty');

      const { default: solve } = await import(pathToFileURL(resolve(dir, 'solution.ts')).href);
      const start = performance.now();
      const answer = String(await solve(input));
      const ms = performance.now() - start;

      let status = '';
      if (useExample) {
        const expected = readTrim(resolve(dir, 'example.answer.txt'));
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
      rows.push({ day: d, part: p, answer, time: formatMs(ms), status });
    } catch (error) {
      failed = true;
      console.error(`${label}: ❌ ${error instanceof Error ? error.message : error}`);
    }
  }
}

if (!useExample && rows.length > 0) {
  writeFileSync(TIMINGS_FILE, JSON.stringify(timings, null, 2) + '\n');
}

if (rows.length > 1) {
  console.log('\nDay  Puzzle  Time        Answer');
  for (const r of rows) {
    console.log(`${pad(r.day)}   ${r.part}       ${r.time.padEnd(11)} ${r.answer} ${r.status}`);
  }
  const total = rows.reduce(
    (sum, r) => sum + parseFloat(r.time) * (r.time.endsWith(' s') ? 1000 : 1),
    0,
  );
  console.log(`\nTotal: ${formatMs(total)}`);
}
if (rows.length === 0 && !failed)
  console.log('Nothing to run. Create a Day with: pnpm init-day <day>');
process.exit(failed ? 1 : 0);
