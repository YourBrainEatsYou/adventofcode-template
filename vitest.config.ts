import { defineConfig } from 'vitest/config';

import { selectionFromEnv, testGlobs } from './src/lib/paths.ts';

const { day, part } = selectionFromEnv();

export default defineConfig({
  test: { include: testGlobs(day, part) },
});
