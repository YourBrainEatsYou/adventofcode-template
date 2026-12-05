import { describe, expect, it } from 'vitest';

import { chars, chunks, grid, lines } from '#utils';

describe('lines', () => {
  it('splits into lines, dropping the trailing newline', () => {
    expect(lines('ab\ncd\n')).toEqual(['ab', 'cd']);
  });

  it('drops empty and whitespace-only lines', () => {
    expect(lines('ab\n\n  \ncd')).toEqual(['ab', 'cd']);
  });

  it('keeps the spaces inside a line', () => {
    expect(lines('  a b\n')).toEqual(['  a b']);
  });

  it('returns nothing for blank input', () => {
    expect(lines('')).toEqual([]);
    expect(lines('\n \n')).toEqual([]);
  });
});

describe('grid', () => {
  it('splits every line into its characters', () => {
    expect(grid('#.\n.#\n')).toEqual([
      ['#', '.'],
      ['.', '#'],
    ]);
  });

  it('keeps spaces as cells', () => {
    expect(grid(' #\n')).toEqual([[' ', '#']]);
  });

  it('returns nothing for blank input', () => {
    expect(grid('')).toEqual([]);
  });
});

describe('chars', () => {
  it('splits into characters, skipping whitespace and newlines', () => {
    expect(chars('ab c\nd\n')).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps a character made of several code units in one piece', () => {
    expect(chars('a🎄b')).toEqual(['a', '🎄', 'b']);
  });

  it('returns nothing for blank input', () => {
    expect(chars('')).toEqual([]);
    expect(chars(' \n\t')).toEqual([]);
  });
});

describe('chunks', () => {
  it('splits on the given separator, trimming the trailing newline off the last chunk', () => {
    expect(chunks('1,2,3\n', ',')).toEqual(['1', '2', '3']);
  });

  it('splits into blocks on blank lines, keeping the newlines inside a block', () => {
    expect(chunks('a\nb\n\nc\n', '\n\n')).toEqual(['a\nb', 'c']);
  });

  it('trims the whitespace around every chunk', () => {
    expect(chunks('a , b', ',')).toEqual(['a', 'b']);
  });

  it('drops empty chunks', () => {
    expect(chunks('a,,b,', ',')).toEqual(['a', 'b']);
  });

  it('accepts a regular expression as separator', () => {
    expect(chunks('1  2\t3\n', /\s+/)).toEqual(['1', '2', '3']);
  });

  it('returns nothing for blank input', () => {
    expect(chunks('', ',')).toEqual([]);
    expect(chunks(' \n', ',')).toEqual([]);
  });
});
