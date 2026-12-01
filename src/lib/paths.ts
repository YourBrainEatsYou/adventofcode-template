import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

export type Part = 1 | 2;

export const ROOT = resolve(import.meta.dirname, '../..');
export const DAYS_DIR = resolve(ROOT, 'src/days');
export const TIMINGS_FILE = resolve(ROOT, 'timings.json');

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
