/** True if the text has anything besides whitespace. */
const isNotBlank = (text: string): boolean => text.trim() !== '';

/** Splits the input on the separator, dropping the blank pieces. */
const splitNotBlank = (input: string, separator: string | RegExp): string[] =>
  input.split(separator).filter(isNotBlank);

/** Splits the input into non-empty lines. */
export const lines = (input: string): string[] => splitNotBlank(input, '\n');

/** Splits the input into a 2D grid of characters. */
export const grid = (input: string): string[][] => lines(input).map((line) => [...line]);

/** Splits the input into single characters, skipping whitespace such as the trailing newline. */
export const chars = (input: string): string[] => [...input].filter(isNotBlank);

/**
 * Splits the input on the given separator (`','`, `'\n\n'` for blocks, `/\s+/`, …), trimming every
 * chunk and dropping the empty ones.
 */
export const chunks = (input: string, separator: string | RegExp): string[] =>
  splitNotBlank(input, separator).map((chunk) => chunk.trim());
