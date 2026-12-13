import { describe, expect, it } from 'vitest';
import { allowance, checkAnswer, diagnoseMultiply, diagnoseSplit, puzzleFeedback } from './check';
import type { MultiplyProblem, SplitProblem } from './generate';
import { puzzleShape } from './puzzle';

const multiply = (a: number, b: number, show: 'plain' | 'boxes' = 'plain'): MultiplyProblem => ({
  kind: 'multiply', key: `mul:${a}x${b}`, a, b, answer: a * b, show, help: 'boxes', dots: false,
});

describe('checking an answer (A3)', () => {
  it('accepts the product and nothing else', () => {
    const problem = multiply(246, 3);
    expect(checkAnswer(problem, 738)).toBe(true);
    for (const wrong of [737, 739, 728, 748, 638, 838, 7380, 73, 249, 0, NaN, 738.5]) {
      expect(checkAnswer(problem, wrong)).toBe(false);
    }
  });

  it('checks a split question', () => {
    const problem: SplitProblem = { kind: 'split', key: 'split:246:1', n: 246, parts: [200, 40, 6], hidden: 1, answer: 40 };
    expect(checkAnswer(problem, 40)).toBe(true);
    expect(checkAnswer(problem, 4)).toBe(false);
  });
});

describe('naming the slip (A4)', () => {
  it('added instead of multiplied', () => {
    expect(diagnoseMultiply(246, 3, 249)).toEqual({ kind: 'added' });
    expect(diagnoseMultiply(4, 3, 7)).toEqual({ kind: 'added' });
  });

  it('carried tens written side by side or dropped', () => {
    // 27 × 4: 2×4 = 8 and 7×4 = 28 written as 828, or the carry dropped: 88.
    expect(diagnoseMultiply(27, 4, 828)).toEqual({ kind: 'no-carry' });
    expect(diagnoseMultiply(27, 4, 88)).toEqual({ kind: 'no-carry' });
    // 246 × 3: 6, 12, 18 → 61218; dropped → 628.
    expect(diagnoseMultiply(246, 3, 61218)).toEqual({ kind: 'no-carry' });
    expect(diagnoseMultiply(246, 3, 628)).toEqual({ kind: 'no-carry' });
  });

  it('place value forgotten', () => {
    // Every digit multiplied as ones: (2 + 4 + 6) × 3 = 36.
    expect(diagnoseMultiply(246, 3, 36)).toEqual({ kind: 'place-value' });
    // A zero lost or added.
    expect(diagnoseMultiply(30, 4, 12)).toEqual({ kind: 'place-value' });
    expect(diagnoseMultiply(200, 4, 8)).toEqual({ kind: 'place-value' });
    expect(diagnoseMultiply(30, 4, 1200)).toEqual({ kind: 'place-value' });
  });

  it('one part off, naming the part', () => {
    expect(diagnoseMultiply(246, 3, 838)).toEqual({ kind: 'part', place: 'hundreds' });
    expect(diagnoseMultiply(246, 3, 728)).toEqual({ kind: 'part', place: 'tens' });
    expect(diagnoseMultiply(246, 3, 741)).toEqual({ kind: 'part', place: 'ones' });
    expect(diagnoseMultiply(27, 4, 98)).toEqual({ kind: 'part', place: 'tens' });
  });

  it('never names a part the number does not have', () => {
    expect(diagnoseMultiply(30, 4, 121)).toEqual({ kind: 'general' });
    expect(diagnoseMultiply(304, 5, 1530)).toEqual({ kind: 'general' });
    expect(diagnoseMultiply(304, 5, 1620)).toEqual({ kind: 'part', place: 'hundreds' });
  });

  it('anything else is general', () => {
    expect(diagnoseMultiply(246, 3, 1234)).toEqual({ kind: 'general' });
    expect(diagnoseMultiply(4, 3, 11)).toEqual({ kind: 'general' });
    expect(diagnoseMultiply(246, 3, 755)).toEqual({ kind: 'general' });
  });

  it('a digit given instead of its value', () => {
    const problem: SplitProblem = { kind: 'split', key: 'k', n: 246, parts: [200, 40, 6], hidden: 1, answer: 40 };
    expect(diagnoseSplit(problem, 4)).toBe('digit');
    expect(diagnoseSplit(problem, 50)).toBe('general');
    expect(diagnoseSplit({ ...problem, hidden: 'whole', answer: 246 }, 2)).toBe('general');
  });
});

describe('puzzle feedback', () => {
  it('says too big or too small when the product is shown', () => {
    const shape = puzzleShape(234, 3, [1], false);
    expect(puzzleFeedback(shape, [5])).toEqual({ kind: 'too-big', a: 254, b: 3, made: 762, want: 702 });
    expect(puzzleFeedback(shape, [1])).toEqual({ kind: 'too-small', a: 214, b: 3, made: 642, want: 702 });
  });

  it('says what the numbers really make when product digits are hidden', () => {
    const shape = puzzleShape(234, 3, [1, 5], false);
    expect(puzzleFeedback(shape, [5, 0])).toEqual({ kind: 'mismatch', a: 254, b: 3, made: 762 });
  });

  it('spots a number starting with zero', () => {
    const shape = puzzleShape(234, 3, [0], false);
    expect(puzzleFeedback(shape, [0])).toEqual({ kind: 'leading-zero' });
  });
});

describe('clean answers', () => {
  it('allows one slip in a boxes question only', () => {
    expect(allowance(multiply(246, 3, 'boxes'))).toBe(1);
    expect(allowance(multiply(246, 3, 'plain'))).toBe(0);
    expect(allowance({ kind: 'split', key: 'k', n: 24, parts: [20, 4], hidden: 0, answer: 20 })).toBe(0);
  });
});
