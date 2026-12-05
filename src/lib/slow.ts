export type SkipCheck = {
  /** Last time recorded in timings.json for the Puzzle, if any. */
  recordedMs: number | undefined;
  thresholdMs: number;
  /** The Puzzle was named explicitly on the command line (`solve 3 2`). */
  partNamed: boolean;
  force: boolean;
  /** Running against the Examples (`--example`) instead of the Input. */
  useExample: boolean;
};

/** Whether `pnpm solve` leaves a slow Puzzle out of the run. */
export function isSkipped({
  recordedMs,
  thresholdMs,
  partNamed,
  force,
  useExample,
}: SkipCheck): boolean {
  if (partNamed || force || useExample) return false;
  return recordedMs !== undefined && recordedMs > thresholdMs;
}

const VITEST_DEFAULT_TIMEOUT_MS = 5000;

/** Timeout for a Puzzle's Input test: twice its last recorded time, at least vitest's default. */
export function inputTimeoutMs(recordedMs: number | undefined): number {
  return Math.max(VITEST_DEFAULT_TIMEOUT_MS, (recordedMs ?? 0) * 2);
}
