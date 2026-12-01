// oxlint-disable vitest/no-conditional-tests vitest/warn-todo
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { listDays, listParts, pad, partDir, inputFile } from '#lib/paths.ts';

const dayFilter = process.env.AOC_DAY ? Number(process.env.AOC_DAY) : undefined;
const partFilter = process.env.AOC_PART ? Number(process.env.AOC_PART) : undefined;

const readTrim = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').trim() : '');
const load = async (day: number, part: number) =>
  (await import(`./days/${pad(day)}/part${part}/solution.ts`)).default as (
    input: string,
  ) => string | number | Promise<string | number>;

const days = listDays().filter((d) => !dayFilter || d === dayFilter);

if (days.length === 0) {
  it.todo('no Days yet: run `pnpm init-day <day>`');
}

for (const day of days) {
  describe(`Day ${pad(day)}`, () => {
    for (const part of listParts(day).filter((p) => !partFilter || p === partFilter)) {
      const dir = partDir(day, part);
      const example = resolve(dir, 'example.txt');
      const expected = readTrim(resolve(dir, 'example.answer.txt'));

      if (expected === '' || readTrim(example) === '') {
        it.todo(`puzzle ${part}: example`);
      } else {
        it(`puzzle ${part}: example`, async () => {
          const solve = await load(day, part);
          expect(String(await solve(readFileSync(example, 'utf8')))).toBe(expected);
        });
      }

      const real = readTrim(resolve(dir, 'answer.txt'));
      if (real !== '' && existsSync(inputFile(day))) {
        it(`puzzle ${part}: input`, async () => {
          const solve = await load(day, part);
          expect(String(await solve(readFileSync(inputFile(day), 'utf8')))).toBe(real);
        });
      }
    }
  });
}
