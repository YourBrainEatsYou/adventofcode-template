/** Splits the input into non-empty lines. */
export const lines = (input: string): string[] =>
  input.split('\n').filter((line) => line.trim() !== '');

/** Splits the input into a 2D grid of characters. */
export const grid = (input: string): string[][] => lines(input).map((line) => [...line]);
