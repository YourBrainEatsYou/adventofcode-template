/** True if the text has anything besides whitespace. */
const isNotBlank = (text: string): boolean => text.trim() !== '';

/** Splits the input into non-empty lines. */
export const lines = (input: string): string[] => input.split('\n').filter(isNotBlank);

/** Splits the input into a 2D grid of characters. */
export const grid = (input: string): string[][] => lines(input).map((line) => [...line]);

/** Splits the input into single characters, skipping whitespace such as the trailing newline. */
export const chars = (input: string): string[] => [...input].filter(isNotBlank);
