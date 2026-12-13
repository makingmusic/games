import { describe, expect, it } from 'vitest';
import { areaModel, digitsOf, fromDigits, needsCarry, placeName, placeParts } from './place';

describe('place value', () => {
  it('splits a number into its parts, leaving zeros out', () => {
    expect(placeParts(246)).toEqual([200, 40, 6]);
    expect(placeParts(304)).toEqual([300, 4]);
    expect(placeParts(320)).toEqual([300, 20]);
    expect(placeParts(7)).toEqual([7]);
    expect(placeParts(0)).toEqual([0]);
    expect(placeParts(1000)).toEqual([1000]);
  });

  it('parts always add back to the number', () => {
    for (let n = 0; n <= 9999; n++) {
      expect(placeParts(n).reduce((sum, part) => sum + part, 0)).toBe(n);
    }
  });

  it('reads and writes digits', () => {
    expect(digitsOf(304)).toEqual([3, 0, 4]);
    expect(fromDigits([3, 0, 4])).toBe(304);
    expect(() => digitsOf(-1)).toThrow();
    expect(() => digitsOf(1.5)).toThrow();
  });

  it('names places', () => {
    expect(placeName(6)).toBe('ones');
    expect(placeName(40)).toBe('tens');
    expect(placeName(200)).toBe('hundreds');
  });

  it('knows when a carry is needed', () => {
    expect(needsCarry(213, 3)).toBe(false);
    expect(needsCarry(246, 3)).toBe(true);
    expect(needsCarry(304, 2)).toBe(false);
  });
});

describe('area model (A5)', () => {
  it('draws 246 × 3 as three boxes', () => {
    const model = areaModel(246, 3);
    expect(model.cols).toEqual([200, 40, 6]);
    expect(model.rows).toEqual([3]);
    expect(model.cells.map((cell) => cell.product)).toEqual([600, 120, 18]);
    expect(model.total).toBe(738);
  });

  it('draws 23 × 14 as four boxes, row by row', () => {
    const model = areaModel(23, 14);
    expect(model.rows).toEqual([10, 4]);
    expect(model.cells.map((cell) => [cell.row, cell.col, cell.product])).toEqual([
      [0, 0, 200],
      [0, 1, 30],
      [1, 0, 80],
      [1, 1, 12],
    ]);
  });

  it('leaves out the box for a zero digit', () => {
    expect(areaModel(304, 5).cells.map((cell) => cell.product)).toEqual([1500, 20]);
  });

  it('boxes sum to a × b for every a from 10 to 999 and b from 2 to 9', () => {
    for (let a = 10; a <= 999; a++) {
      for (let b = 2; b <= 9; b++) {
        const model = areaModel(a, b);
        expect(model.cells.reduce((sum, cell) => sum + cell.product, 0)).toBe(a * b);
        expect(model.total).toBe(a * b);
      }
    }
  });

  it('boxes sum to a × b for two-digit multipliers', () => {
    for (let a = 10; a <= 999; a += 7) {
      for (let b = 11; b <= 49; b++) {
        const model = areaModel(a, b);
        expect(model.cells).toHaveLength(model.rows.length * model.cols.length);
        expect(model.cells.reduce((sum, cell) => sum + cell.product, 0)).toBe(a * b);
      }
    }
  });
});
