import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { dayDir, nextExampleName, pad, parseSelection, partDir, ROOT } from '#lib/paths.ts';

const USAGE = `Usage: pnpm example <day> <part|shared> [answer...] [--input <text>]

  pnpm example 2 1 16 --input obbvb   one-line Example for Puzzle 1, given inline
  pnpm example 3 1 42                 paste the Example, then Ctrl-D
  pnpm example 3 1                    answer left empty (shows as todo)
  pnpm example 3 shared 42            shared by both Puzzles, answer for Puzzle 1
  pnpm example 3 shared 42 99         … and for Puzzle 2`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { input: { type: 'string', short: 'i' } },
});

const [dayArg, partArg, ...answers] = positionals;
const shared = partArg === 'shared';
const { day, part } = parseSelection(
  [dayArg, shared ? undefined : partArg].filter((a) => a !== undefined),
);
if (!day || (!part && !shared) || answers.length > (shared ? 2 : 1)) {
  console.error(USAGE);
  process.exit(1);
}

if (!existsSync(dayDir(day))) {
  console.error(`Day ${pad(day)} doesn't exist yet. Run: pnpm init-day ${day}`);
  process.exit(1);
}

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) console.log('Paste the Example, then press Ctrl-D on an empty line:');
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  return text;
}

// Drop blank lines around the Example, but keep leading spaces of its first line (grids).
const raw = values.input ?? (await readStdin());
const input = raw.replace(/^\s*\n/, '').trimEnd();
if (input === '') {
  console.error('❌ The Example is empty, nothing written.');
  process.exit(1);
}

// A shared Example's input goes in the Day folder; answers always go in the Puzzle folders.
const parts = shared ? ([1, 2] as const) : ([part!] as const);
const inputDir = shared ? dayDir(day) : partDir(day, part!);
const name = nextExampleName([dayDir(day), ...parts.map((p) => partDir(day, p))]);

const inputFile = resolve(inputDir, `${name}.txt`);
writeFileSync(inputFile, `${input}\n`);
console.log(`📝 ${relative(ROOT, inputFile)}`);

parts.forEach((p, i) => {
  const answer = answers[i] ?? '';
  const dir = partDir(day, p);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, `${name}.answer.txt`), answer === '' ? '' : `${answer}\n`);
  console.log(`   Puzzle ${p} → ${answer === '' ? '(no answer yet)' : answer}`);
});
