import { describe, expect, it } from 'vitest';
import { blankIndexes, checkPuzzle, groupIndexes, hasLeadingZero, puzzleShape, readPuzzle, solvePuzzle } from './puzzle';

describe('puzzle shapes', () => {
  it('writes 234 × 3 = 702 with the tens digit hidden', () => {
    const shape = puzzleShape(234, 3, [1], false);
    expect(shape.cells.map((cell) => cell.given)).toEqual([2, null, 4, 3, 7, 0, 2]);
    expect(shape.tiles).toBeNull();
    expect(blankIndexes(shape)).toEqual([1]);
    expect(groupIndexes(234, 3)).toEqual({ a: [0, 1, 2], b: [3], p: [4, 5, 6] });
  });

  it('reads the numbers back with a fill', () => {
    const shape = puzzleShape(234, 3, [1, 5], false);
    expect(readPuzzle(shape, [3, 0])).toEqual({ a: 234, b: 3, p: 702 });
    expect(readPuzzle(shape, [3, null])).toEqual({ a: 234, b: 3, p: null });
  });

  it('gives a tile puzzle the hidden digits as tiles', () => {
    const shape = puzzleShape(17, 4, [0, 1, 3], true);
    expect(shape.tiles).toEqual([1, 7, 6]);
  });
});

describe('checking a puzzle (A3)', () => {
  const shape = puzzleShape(234, 3, [1], false);

  it('accepts only the digit that makes the multiplication true', () => {
    for (let d = 0; d <= 9; d++) expect(checkPuzzle(shape, [d])).toBe(d === 3);
  });

  it('refuses an unfinished or malformed fill', () => {
    expect(checkPuzzle(shape, [])).toBe(false);
    expect(checkPuzzle(shape, [null])).toBe(false);
    expect(checkPuzzle(shape, [3, 3])).toBe(false);
    expect(checkPuzzle(shape, [12])).toBe(false);
    expect(checkPuzzle(shape, [1.5])).toBe(false);
  });

  it('refuses a number that starts with zero', () => {
    // _5 × 2 = 10: 05 × 2 is 10, but 05 is not a two-digit number.
    const leading = { cells: [{ group: 'a' as const, given: null }, { group: 'a' as const, given: 5 }, { group: 'b' as const, given: 2 }, { group: 'p' as const, given: 1 }, { group: 'p' as const, given: 0 }], tiles: null };
    expect(hasLeadingZero(leading, [0])).toBe(true);
    expect(checkPuzzle(leading, [0])).toBe(false);
    expect(solvePuzzle(leading)).toEqual([]);
  });

  it('holds a tile puzzle to its tiles', () => {
    const tiles = puzzleShape(17, 4, [0, 1, 3], true);
    expect(checkPuzzle(tiles, [1, 7, 6])).toBe(true);
    expect(checkPuzzle(tiles, [7, 1, 6])).toBe(false);
    // 2 × 4 = 8 style cheats: right arithmetic with digits that are not the tiles.
    const cheat = puzzleShape(12, 4, [0, 1, 3, 4], true);
    expect(checkPuzzle(cheat, [1, 2, 4, 8])).toBe(true);
    expect(checkPuzzle(cheat, [2, 2, 8, 8])).toBe(false);
  });
});

describe('solving a puzzle', () => {
  it('finds the one answer of 2_4 × 3 = 702', () => {
    expect(solvePuzzle(puzzleShape(234, 3, [1], false))).toEqual([[3]]);
  });

  it('finds every answer when there are several', () => {
    // _ × _ = 12 with a one-digit product hidden entirely: 2×6, 3×4, 4×3, 6×2.
    const shape = puzzleShape(3, 4, [0, 1], false);
    expect(solvePuzzle(shape)).toEqual([[2, 6], [3, 4], [4, 3], [6, 2]]);
  });

  it('counts equal tiles once', () => {
    // 11 × 5 = 55 with both ones of 11 as tiles: one answer, not two.
    const shape = puzzleShape(11, 5, [0, 1], true);
    expect(solvePuzzle(shape)).toEqual([[1, 1]]);
  });

  it('tells apart tile orders that both work', () => {
    // _ × _ = 12 with tiles 3 and 4: 3 × 4 and 4 × 3.
    const shape = puzzleShape(3, 4, [0, 1], true);
    expect(solvePuzzle(shape)).toEqual([[3, 4], [4, 3]]);
  });
});
