import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { ensureInput } from '#lib/aoc.ts';
import { dayDir, pad, parseSelection, partDir } from '#lib/paths.ts';

const args = process.argv.slice(2);
const withShared = args.includes('--shared');
const { day } = parseSelection(args.filter((a) => !a.startsWith('--')).slice(0, 1));
if (!day) {
  console.error('Usage: pnpm init-day <day> [--shared]   e.g. pnpm init-day 3');
  process.exit(1);
}

const SHARED_TEMPLATE = `import { lines } from '#utils';

/** Input preparation shared by both Puzzles. */
export function parse(input: string): string[] {
  return lines(input);
}
`;

const SHARED_TEST_TEMPLATE = `import { describe, expect, it } from 'vitest';

import { parse } from './shared.ts';

describe('parse', () => {
  it('splits the Input into lines', () => {
    expect(parse('a\\nb\\n')).toEqual(['a', 'b']);
  });
});
`;

const SOLUTION_TEMPLATE = `export default function solve(input: string): string | number {
  return 0;
}
`;

const SOLUTION_WITH_SHARED_TEMPLATE = `import { parse } from '../shared.ts';

export default function solve(input: string): string | number {
  const data = parse(input);

  return data.length;
}
`;

/** Never overwrites an existing file. */
function writeIfMissing(file: string, content: string) {
  try {
    writeFileSync(file, content, { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}

mkdirSync(dayDir(day), { recursive: true });
if (withShared) {
  writeIfMissing(resolve(dayDir(day), 'shared.ts'), SHARED_TEMPLATE);
  writeIfMissing(resolve(dayDir(day), 'shared.test.ts'), SHARED_TEST_TEMPLATE);
}

for (const part of [1, 2] as const) {
  const dir = partDir(day, part);
  mkdirSync(dir, { recursive: true });
  writeIfMissing(
    resolve(dir, 'solution.ts'),
    withShared ? SOLUTION_WITH_SHARED_TEMPLATE : SOLUTION_TEMPLATE,
  );
}
console.log(`📁 Day ${pad(day)} scaffolded in src/days/${pad(day)}`);

try {
  await ensureInput(day);
} catch (error) {
  console.warn(`⚠️  Input not downloaded: ${error instanceof Error ? error.message : error}`);
  console.warn(
    '   Paste it into input.txt yourself, or fix the problem and run: pnpm solve ' + day,
  );
}
