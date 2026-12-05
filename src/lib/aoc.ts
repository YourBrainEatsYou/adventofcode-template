import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { inputFile, ROOT } from '#lib/paths.ts';

const config = JSON.parse(readFileSync(resolve(ROOT, 'aoc.config.json'), 'utf8'));
export const YEAR: number = config.year;
/** `pnpm solve` skips Puzzles whose last recorded time is above this, unless named or forced. */
export const SLOW_THRESHOLD_MS: number = config.slowThresholdMs ?? 5000;

/**
 * AoC asks automated clients to identify themselves. Uses this repo's own
 * origin URL (credentials stripped), or a generic name if there is none.
 */
function userAgent(): string {
  try {
    const url = execFileSync('git', ['remote', 'get-url', 'origin'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const cleaned = url
      .replace(/^[a-z+]+:\/\//, '')
      .replace(/^[^@/]*@/, '')
      .replace(':', '/')
      .replace(/\.git$/, '');
    return cleaned || 'adventofcode-boilerplate';
  } catch {
    return 'adventofcode-boilerplate';
  }
}
const USER_AGENT = userAgent();

async function get(day: number, suffix: string, withSession: boolean): Promise<string> {
  const headers: Record<string, string> = { 'user-agent': USER_AGENT };
  if (withSession) {
    const session = process.env.AOC_SESSION;
    if (!session) {
      throw new Error(
        'AOC_SESSION is not set. Put your session cookie in .env (see .env.example).',
      );
    }
    headers.cookie = `session=${session}`;
  }
  const res = await fetch(`https://adventofcode.com/${YEAR}/day/${day}${suffix}`, { headers });
  if (!res.ok) {
    const hint =
      res.status === 404
        ? ' (is the Day unlocked yet?)'
        : res.status === 400 || res.status === 500
          ? ' (is AOC_SESSION valid?)'
          : '';
    throw new Error(`AoC answered ${res.status} for day ${day}${hint}`);
  }
  return res.text();
}

/** Returns the Input of a Day, downloading it once if it is not on disk yet. */
export async function ensureInput(day: number): Promise<string> {
  const file = inputFile(day);
  if (existsSync(file) && readFileSync(file, 'utf8').trim() !== '') {
    return readFileSync(file, 'utf8');
  }
  const text = await get(day, '/input', true);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  console.log(`⬇️  Downloaded input for day ${day}`);
  return text;
}

/** Scrapes the Puzzle title of a Day from the public puzzle page. */
export async function fetchTitle(day: number): Promise<string | undefined> {
  const html = await get(day, '', false);
  return /<h2>--- Day \d+: (.*?) ---<\/h2>/.exec(html)?.[1];
}
