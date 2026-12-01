import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fetchTitle, YEAR } from '#lib/aoc.ts';
import { formatMs } from '#lib/format.ts';
import { listDays, pad, ROOT, TIMINGS_FILE } from '#lib/paths.ts';

const START = '<!-- days:start -->';
const END = '<!-- days:end -->';
const readmeFile = resolve(ROOT, 'README.md');
const timings = existsSync(TIMINGS_FILE) ? JSON.parse(readFileSync(TIMINGS_FILE, 'utf8')) : {};

const readme = readFileSync(readmeFile, 'utf8');

// Keep an emoji you added by hand to a Day heading across regenerations.
const emojiFor = (day: number) =>
  new RegExp(`^### (\\S+) \\[Day ${day}\\b`, 'm').exec(readme)?.[1];

// If the title can't be fetched (offline), keep the one already in the README.
const titleFor = (day: number) =>
  new RegExp(`\\[Day ${day}: ([^\\]]+)\\]`).exec(readme)?.[1];

const sections: string[] = [];
for (const day of listDays()) {
  const title = (await fetchTitle(day).catch(() => undefined)) ?? titleFor(day);
  const heading = title ? `Day ${day}: ${title}` : `Day ${day}`;
  const t = timings[pad(day)] ?? {};
  const cell = (p: 1 | 2) => (t[p] === undefined ? '–' : formatMs(t[p]));

  const emoji = emojiFor(day);

  sections.push(
    `### ${emoji ? `${emoji} ` : ''}[${heading}](https://adventofcode.com/${YEAR}/day/${day})\n\n` +
      `\`\`\`zsh\npnpm solve ${day}\n\`\`\`\n\n` +
      `| Puzzle | Time |\n|---|---|\n| 1 | ${cell(1)} |\n| 2 | ${cell(2)} |`,
  );
}

const [head, rest] = readme.split(START);
const tail = rest?.split(END)[1];
if (head === undefined || tail === undefined) {
  console.error(`README.md needs the markers ${START} and ${END}`);
  process.exit(1);
}
writeFileSync(readmeFile, `${head}${START}\n\n${sections.join('\n\n')}\n\n${END}${tail}`);
console.log(`README updated with ${sections.length} day(s)`);
