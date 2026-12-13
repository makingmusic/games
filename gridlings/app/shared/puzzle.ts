/**
 * Missing-digit and digit-tile puzzles: a multiplication with some digits
 * hidden. solvePuzzle is a brute-force solver that knows nothing about how a
 * puzzle was made; the generators keep only puzzles it finds exactly one
 * answer for.
 */
import { digitsOf, fromDigits } from './place';

export type PuzzleGroup = 'a' | 'b' | 'p';

export interface PuzzleCell {
  group: PuzzleGroup;
  /** The digit shown, or null for a blank the child fills. */
  given: number | null;
}

/** a × b = p written out digit by digit: the cells of a, then b, then p. */
export interface PuzzleShape {
  cells: PuzzleCell[];
  /**
   * null: any digit may go in a blank (keypad). Otherwise the digit tiles to
   * place, each used exactly once (one tile per blank).
   */
  tiles: number[] | null;
}

/** The indexes of the blanks, in reading order. */
export function blankIndexes(shape: PuzzleShape): number[] {
  return shape.cells.flatMap((cell, i) => (cell.given === null ? [i] : []));
}

/** The numbers a, b and p once the blanks hold `fill` (one digit per blank, reading order). */
export function readPuzzle(shape: PuzzleShape, fill: readonly (number | null)[]): Record<PuzzleGroup, number | null> {
  const groups: Record<PuzzleGroup, number[]> = { a: [], b: [], p: [] };
  const complete: Record<PuzzleGroup, boolean> = { a: true, b: true, p: true };
  let next = 0;
  for (const cell of shape.cells) {
    const digit = cell.given ?? fill[next++] ?? null;
    if (digit === null) complete[cell.group] = false;
    else groups[cell.group].push(digit);
  }
  return {
    a: complete.a ? fromDigits(groups.a) : null,
    b: complete.b ? fromDigits(groups.b) : null,
    p: complete.p ? fromDigits(groups.p) : null,
  };
}

/** True when a number written with more than one digit would start with 0. */
export function hasLeadingZero(shape: PuzzleShape, fill: readonly (number | null)[]): boolean {
  let next = 0;
  let previous: PuzzleGroup | null = null;
  const sizes: Record<PuzzleGroup, number> = { a: 0, b: 0, p: 0 };
  for (const cell of shape.cells) sizes[cell.group]++;
  for (const cell of shape.cells) {
    const digit = cell.given ?? fill[next++] ?? null;
    if (cell.group !== previous && digit === 0 && sizes[cell.group] > 1) return true;
    previous = cell.group;
  }
  return false;
}

function sameTiles(fill: readonly number[], tiles: readonly number[]): boolean {
  if (fill.length !== tiles.length) return false;
  const left = tiles.slice().sort((x, y) => x - y);
  const right = fill.slice().sort((x, y) => x - y);
  return left.every((d, i) => d === right[i]);
}

/** Is this fill a right answer? Decided by the arithmetic, not by a stored answer. */
export function checkPuzzle(shape: PuzzleShape, fill: readonly (number | null)[]): boolean {
  const blanks = blankIndexes(shape).length;
  if (fill.length !== blanks) return false;
  if (fill.some((d) => d === null || !Number.isInteger(d) || d < 0 || d > 9)) return false;
  const digits = fill as number[];
  if (shape.tiles && !sameTiles(digits, shape.tiles)) return false;
  if (hasLeadingZero(shape, digits)) return false;
  const { a, b, p } = readPuzzle(shape, digits);
  return a !== null && b !== null && p !== null && a * b === p;
}

/** Every fill that is a right answer (each a list of digits for the blanks, in reading order). */
export function solvePuzzle(shape: PuzzleShape): number[][] {
  const blanks = blankIndexes(shape).length;
  const solutions: number[][] = [];
  const fill: number[] = [];
  if (shape.tiles) {
    if (shape.tiles.length !== blanks) return [];
    const tiles = shape.tiles.slice().sort((x, y) => x - y);
    const used = tiles.map(() => false);
    const place = (): void => {
      if (fill.length === blanks) {
        if (checkPuzzle(shape, fill)) solutions.push(fill.slice());
        return;
      }
      for (let i = 0; i < tiles.length; i++) {
        // Equal tiles are interchangeable: try each value once per position.
        if (used[i] || (i > 0 && tiles[i] === tiles[i - 1] && !used[i - 1])) continue;
        used[i] = true;
        fill.push(tiles[i]!);
        place();
        fill.pop();
        used[i] = false;
      }
    };
    place();
    return solutions;
  }
  const count = 10 ** blanks;
  for (let n = 0; n < count; n++) {
    fill.length = 0;
    let rest = n;
    for (let i = 0; i < blanks; i++) {
      fill.unshift(rest % 10);
      rest = Math.floor(rest / 10);
    }
    if (checkPuzzle(shape, fill)) solutions.push(fill.slice());
  }
  return solutions;
}

/** The cells of a × b = a·b with the cells at `hidden` (indexes) blanked. */
export function puzzleShape(a: number, b: number, hidden: readonly number[], asTiles: boolean): PuzzleShape {
  const groups: [PuzzleGroup, number[]][] = [
    ['a', digitsOf(a)],
    ['b', digitsOf(b)],
    ['p', digitsOf(a * b)],
  ];
  const all = groups.flatMap(([group, digits]) => digits.map((digit) => ({ group, digit })));
  const hide = new Set(hidden);
  const cells = all.map(({ group, digit }, i): PuzzleCell => ({ group, given: hide.has(i) ? null : digit }));
  const tiles = asTiles ? all.filter((_, i) => hide.has(i)).map(({ digit }) => digit) : null;
  return { cells, tiles };
}

/** The indexes of each group's cells in a shape for a × b. */
export function groupIndexes(a: number, b: number): Record<PuzzleGroup, number[]> {
  const aLen = digitsOf(a).length;
  const bLen = digitsOf(b).length;
  const pLen = digitsOf(a * b).length;
  const range = (start: number, length: number) => Array.from({ length }, (_, i) => start + i);
  return { a: range(0, aLen), b: range(aLen, bLen), p: range(aLen + bLen, pLen) };
}
