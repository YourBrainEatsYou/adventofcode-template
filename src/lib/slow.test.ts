import { expect, it } from 'vitest';

import { inputTimeoutMs, isSkipped } from '#lib/slow.ts';

const base = { thresholdMs: 5000, partNamed: false, force: false, useExample: false };

it('skips a Puzzle whose last recorded time is above the threshold', () => {
  expect(isSkipped({ ...base, recordedMs: 20374.54 })).toBe(true);
});

it('runs a Puzzle at or under the threshold, or one that was never timed', () => {
  expect(isSkipped({ ...base, recordedMs: 27.76 })).toBe(false);
  expect(isSkipped({ ...base, recordedMs: 5000 })).toBe(false);
  expect(isSkipped({ ...base, recordedMs: undefined })).toBe(false);
});

it('runs a slow Puzzle when it is named, forced, or run against its Examples', () => {
  const slow = { ...base, recordedMs: 20374.54 };
  expect(isSkipped({ ...slow, partNamed: true })).toBe(false);
  expect(isSkipped({ ...slow, force: true })).toBe(false);
  expect(isSkipped({ ...slow, useExample: true })).toBe(false);
});

it("gives an Input test twice the Puzzle's recorded time, but never less than vitest's 5 s", () => {
  expect(inputTimeoutMs(20374.54)).toBe(40749.08);
  expect(inputTimeoutMs(27.76)).toBe(5000);
  expect(inputTimeoutMs(undefined)).toBe(5000);
});
