import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type Part = 1 | 2;

export const ROOT = resolve(import.meta.dirname, '../..');
export const DAYS_DIR = resolve(ROOT, 'src/days');
export const TIMINGS_FILE = resolve(ROOT, 'timings.json');

/** Last recorded time in ms per Day (`"03"`) and Puzzle, as `pnpm solve` writes it. */
export type Timings = Record<string, Partial<Record<Part, number>>>;

export const readTimings = (): Timings =>
  existsSync(TIMINGS_FILE) ? JSON.parse(readFileSync(TIMINGS_FILE, 'utf8')) : {};

export const pad = (day: number): string => String(day).padStart(2, '0');
export const dayDir = (day: number): string => resolve(DAYS_DIR, pad(day));
export const inputFile = (day: number): string => resolve(dayDir(day), 'input.txt');
export const partDir = (day: number, part: Part): string => resolve(dayDir(day), `part${part}`);

/** All Days that have a folder, ascending. */
export function listDays(): number[] {
  if (!existsSync(DAYS_DIR)) return [];
  return readdirSync(DAYS_DIR)
    .filter((name) => /^\d{2}$/.test(name))
    .map(Number)
    .toSorted((a, b) => a - b);
}

/** Puzzles of a Day that have a solution file. */
export function listParts(day: number): Part[] {
  return ([1, 2] as const).filter((part) => existsSync(resolve(partDir(day, part), 'solution.ts')));
}

/** Parses the optional [day] [part] positional arguments. */
export function parseSelection(positionals: string[]): { day?: number; part?: Part } {
  const [dayArg, partArg] = positionals;
  const day = dayArg === undefined ? undefined : Number(dayArg);
  const part = partArg === undefined ? undefined : Number(partArg);
  if (day !== undefined && !(Number.isInteger(day) && day >= 1 && day <= 25)) {
    throw new Error(`Invalid day "${dayArg}" (expected 1-25)`);
  }
  if (part !== undefined && part !== 1 && part !== 2) {
    throw new Error(`Invalid part "${partArg}" (expected 1 or 2)`);
  }
  return { day, part };
}

/**
 * An Example of a Puzzle: its input file and the expected answer ('' if not known yet).
 * `shared` Examples live in the Day folder and count for both Puzzles.
 */
export type Example = { name: string; file: string; expected: string; shared: boolean };

const isExampleInput = (f: string) =>
  f.startsWith('example') && f.endsWith('.txt') && !f.endsWith('.answer.txt');

/** `example<suffix>` names of the Example inputs in a folder. */
const exampleNames = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter(isExampleInput)
        .map((f) => f.slice(0, -'.txt'.length))
    : [];

/**
 * Examples of a Puzzle: every `example<suffix>.txt` in the Puzzle folder, plus the shared ones in
 * its Day folder (a Puzzle's own Example wins on a name clash). The answer is always read from
 * `example<suffix>.answer.txt` in the Puzzle folder.
 */
export function listExamples(dir: string): Example[] {
  const sharedDir = dirname(dir);
  const own = exampleNames(dir);
  const fromDay = exampleNames(sharedDir).filter((name) => !own.includes(name));

  return [
    ...own.map((name) => ({ name, base: dir, shared: false })),
    ...fromDay.map((name) => ({ name, base: sharedDir, shared: true })),
  ]
    .map(({ name, base, shared }) => {
      const answer = resolve(dir, `${name}.answer.txt`);
      const expected = existsSync(answer) ? readFileSync(answer, 'utf8').trim() : '';
      return { name, file: resolve(base, `${name}.txt`), expected, shared };
    })
    .toSorted((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}

/** First Example name (`example`, `example2`, …) not used yet in any of the given folders. */
export function nextExampleName(dirs: string[]): string {
  const taken = new Set(dirs.flatMap(exampleNames));
  if (!taken.has('example')) return 'example';
  let n = 2;
  while (taken.has(`example${n}`)) n++;
  return `example${n}`;
}

/**
 * vitest include globs for `pnpm test [day] [part]`: everything, or a Day's Examples plus the unit
 * tests (`*.test.ts`) in its folder. A Puzzle gets the Day-level ones and its own, not the other
 * Puzzle's.
 */
export function testGlobs(day?: number, part?: Part): string[] {
  if (!day) return ['src/**/*.test.ts'];
  const dir = `src/days/${pad(day)}`;
  const unitTests = part
    ? [`${dir}/*.test.ts`, `${dir}/part${part}/**/*.test.ts`]
    : [`${dir}/**/*.test.ts`];
  return ['src/solutions.test.ts', ...unitTests];
}
