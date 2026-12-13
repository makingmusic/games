/**
 * Place value and the area model ("boxes"): the reason a long multiplication
 * works. 246 × 3 is 200 × 3 and 40 × 3 and 6 × 3, added up.
 */

/** The digits of a whole number, biggest place first. digitsOf(304) is [3, 0, 4]. */
export function digitsOf(n: number): number[] {
  if (!Number.isInteger(n) || n < 0) throw new Error(`not a whole number: ${n}`);
  return String(n).split('').map(Number);
}

export function fromDigits(digits: readonly number[]): number {
  return digits.reduce((value, d) => value * 10 + d, 0);
}

/**
 * A number split by place value, biggest part first, zero parts left out.
 * placeParts(246) is [200, 40, 6]; placeParts(304) is [300, 4]; placeParts(0) is [0].
 */
export function placeParts(n: number): number[] {
  const digits = digitsOf(n);
  const parts: number[] = [];
  digits.forEach((d, i) => {
    if (d !== 0) parts.push(d * 10 ** (digits.length - 1 - i));
  });
  return parts.length > 0 ? parts : [0];
}

/** "hundreds", "tens" or "ones" for a part such as 200, 40 or 6. */
export function placeName(part: number): 'ones' | 'tens' | 'hundreds' | 'thousands' {
  if (part >= 1000) return 'thousands';
  if (part >= 100) return 'hundreds';
  if (part >= 10) return 'tens';
  return 'ones';
}

export interface AreaCell {
  row: number;
  col: number;
  /** The part of the first number heading this column (200, 40, 6). */
  colPart: number;
  /** The part of the second number heading this row (3, or 10 and 4 for 14). */
  rowPart: number;
  product: number;
}

export interface AreaModel {
  a: number;
  b: number;
  /** Parts of a, across the top. */
  cols: number[];
  /** Parts of b, down the side. */
  rows: number[];
  /** Every box, row by row. */
  cells: AreaCell[];
  total: number;
}

/** The boxes for a × b: one per pair of parts. Their products add up to a × b. */
export function areaModel(a: number, b: number): AreaModel {
  const cols = placeParts(a);
  const rows = placeParts(b);
  const cells: AreaCell[] = [];
  rows.forEach((rowPart, row) => {
    cols.forEach((colPart, col) => {
      cells.push({ row, col, colPart, rowPart, product: colPart * rowPart });
    });
  });
  return { a, b, cols, rows, cells, total: a * b };
}

/** True when multiplying a by the single digit b needs a carry somewhere. */
export function needsCarry(a: number, b: number): boolean {
  return digitsOf(a).some((d) => d * b >= 10);
}
