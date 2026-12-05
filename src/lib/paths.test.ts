import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import { listExamples, nextExampleName, testGlobs } from '#lib/paths.ts';

/** A Day folder with the given files (paths relative to it, e.g. `part1/example.txt`). */
function dayDirWith(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'aoc-day-'));
  mkdirSync(join(dir, 'part1'));
  mkdirSync(join(dir, 'part2'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

const summary = (dir: string) =>
  listExamples(dir).map(({ name, expected, shared }) => [name, expected, shared]);

it('finds the single Example with its expected answer', () => {
  const day = dayDirWith({
    'part1/solution.ts': '',
    'part1/example.txt': 'abc\n',
    'part1/example.answer.txt': '42\n',
  });
  const dir = join(day, 'part1');

  expect(listExamples(dir)).toEqual([
    { name: 'example', file: join(dir, 'example.txt'), expected: '42', shared: false },
  ]);
});

it('pairs every Example with its own answer, plain one first, then in natural order', () => {
  const day = dayDirWith({
    'part1/example10.txt': 'j',
    'part1/example10.answer.txt': '10',
    'part1/example2.txt': 'b',
    'part1/example2.answer.txt': '2',
    'part1/example.txt': 'a',
    'part1/example.answer.txt': '1',
    'part1/example-edge.txt': 'e',
    'part1/example-edge.answer.txt': 'edge',
  });

  expect(summary(join(day, 'part1')).map(([name, expected]) => [name, expected])).toEqual([
    ['example', '1'],
    ['example-edge', 'edge'],
    ['example2', '2'],
    ['example10', '10'],
  ]);
});

it('keeps an Example without an answer yet, and ignores the real answer and the Input', () => {
  const day = dayDirWith({
    'part1/example.txt': 'a',
    'part1/answer.txt': '99',
    'input.txt': 'real',
  });

  expect(summary(join(day, 'part1'))).toEqual([['example', '', false]]);
});

it('gives a shared Example to both Puzzles, each with its own answer', () => {
  const day = dayDirWith({
    'example.txt': 'both',
    'part1/example.answer.txt': '1',
    'part2/example.answer.txt': '2',
    'part2/example2.txt': 'only two',
    'part2/example2.answer.txt': '22',
  });

  expect(listExamples(join(day, 'part1'))).toEqual([
    { name: 'example', file: join(day, 'example.txt'), expected: '1', shared: true },
  ]);
  expect(summary(join(day, 'part2'))).toEqual([
    ['example', '2', true],
    ['example2', '22', false],
  ]);
});

it("lets a Puzzle's own Example win over a shared one with the same name", () => {
  const day = dayDirWith({ 'example.txt': 'shared', 'part1/example.txt': 'own' });

  expect(listExamples(join(day, 'part1'))).toMatchObject([
    { file: join(day, 'part1/example.txt'), shared: false },
  ]);
});

it('names the next Example: the first one not used in any of the folders', () => {
  const day = dayDirWith({ 'example.txt': 'a', 'part1/example2.txt': 'b' });

  expect(nextExampleName([join(day, 'part2')])).toBe('example');
  expect(nextExampleName([day, join(day, 'part2')])).toBe('example2');
  expect(nextExampleName([day, join(day, 'part1')])).toBe('example3');
});

it('runs every test file when no Day is selected', () => {
  expect(testGlobs()).toEqual(['src/**/*.test.ts']);
});

it('scopes a Day to its Examples and its own unit tests', () => {
  expect(testGlobs(5)).toEqual(['src/solutions.test.ts', 'src/days/05/**/*.test.ts']);
});

it("scopes a Puzzle to its Examples, the Day's unit tests and its own, not the other Puzzle's", () => {
  expect(testGlobs(5, 1)).toEqual([
    'src/solutions.test.ts',
    'src/days/05/*.test.ts',
    'src/days/05/part1/**/*.test.ts',
  ]);
});
