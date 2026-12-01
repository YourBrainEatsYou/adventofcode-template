import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

import { parseSelection, ROOT } from '#lib/paths.ts';

// pnpm test [day] [part] [vitest flags...]; --watch starts watch mode.
const args = process.argv.slice(2);
const positionals = args.filter((a) => /^\d+$/.test(a));
const flags = args.filter((a) => !/^\d+$/.test(a));
const { day, part } = parseSelection(positionals);

const watch = flags.includes('--watch') || flags.includes('-w');
const vitestArgs = watch ? flags.filter((f) => f !== '-w') : ['run', ...flags];

const result = spawnSync(resolve(ROOT, 'node_modules/.bin/vitest'), vitestArgs, {
  stdio: 'inherit',
  env: {
    ...process.env,
    ...(day ? { AOC_DAY: String(day) } : {}),
    ...(part ? { AOC_PART: String(part) } : {}),
  },
});
process.exit(result.status ?? 1);
