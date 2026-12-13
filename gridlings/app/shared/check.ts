/**
 * Checking answers, and naming the likely slip behind a wrong one so the
 * buddy can say something more useful than "try again".
 */
import type { MultiplyProblem, Problem, SplitProblem } from './generate';
import { digitsOf } from './place';
import { hasLeadingZero, readPuzzle, type PuzzleShape } from './puzzle';

/** Is `answer` right for a question with one number as its answer? */
export function checkAnswer(problem: MultiplyProblem | SplitProblem, answer: number): boolean {
  return Number.isInteger(answer) && answer === problem.answer;
}

export type Slip =
  /** The two numbers were added. */
  | { kind: 'added' }
  /** Each digit was multiplied and the carried tens were lost or written in place. */
  | { kind: 'no-carry' }
  /** Place value was lost: digits multiplied as ones, or a zero dropped or added. */
  | { kind: 'place-value' }
  /** One part is off by a whole number of ones, tens or hundreds. */
  | { kind: 'part'; place: 'ones' | 'tens' | 'hundreds' | 'thousands' }
  | { kind: 'general' };

/** The likely slip behind a wrong answer to a × b. */
export function diagnoseMultiply(a: number, b: number, answer: number): Slip {
  const right = a * b;
  if (answer === right) return { kind: 'general' };
  if (answer === a + b) return { kind: 'added' };
  if (a >= 10 && b < 10) {
    const digits = digitsOf(a);
    const sideBySide = Number(digits.map((d) => String(d * b)).join(''));
    const dropped = Number(digits.map((d) => String((d * b) % 10)).join(''));
    if (answer === sideBySide || answer === dropped) return { kind: 'no-carry' };
    const asOnes = digits.reduce((sum, d) => sum + d * b, 0);
    if (answer === asOnes) return { kind: 'place-value' };
  }
  if (answer * 10 === right || answer * 100 === right || answer === right * 10) return { kind: 'place-value' };
  if (a >= 10) {
    // Only name a part the number really has: 30 × 4 has no ones part to check.
    const digits = digitsOf(a);
    const has = (fromRight: number) => (digits[digits.length - 1 - fromRight] ?? 0) !== 0;
    const off = Math.abs(answer - right);
    if (off % 100 === 0 && has(2) && off <= 900 * Math.max(b, 1)) return { kind: 'part', place: 'hundreds' };
    if (off % 10 === 0 && off < 1000 && has(1)) return { kind: 'part', place: 'tens' };
    if (off < 10 && has(0)) return { kind: 'part', place: 'ones' };
  }
  return { kind: 'general' };
}

/** For a split question: did the child give the digit (4) instead of its value (40)? */
export function diagnoseSplit(problem: SplitProblem, answer: number): 'digit' | 'general' {
  if (problem.hidden === 'whole') return 'general';
  const part = problem.parts[problem.hidden]!;
  const digit = Number(String(part)[0]);
  return part >= 10 && answer === digit ? 'digit' : 'general';
}

export type PuzzleFeedback =
  | { kind: 'leading-zero' }
  /** Both numbers are filled and the product is fully shown: the try made `made`, the puzzle wants `want`. */
  | { kind: 'too-big' | 'too-small'; a: number; b: number; made: number; want: number }
  /** Both numbers are known but the filled product digits do not match a × b. */
  | { kind: 'mismatch'; a: number; b: number; made: number }
  | { kind: 'general' };

/** What to say about a complete but wrong fill of a puzzle. */
export function puzzleFeedback(shape: PuzzleShape, fill: readonly (number | null)[]): PuzzleFeedback {
  if (hasLeadingZero(shape, fill)) return { kind: 'leading-zero' };
  const { a, b, p } = readPuzzle(shape, fill);
  if (a === null || b === null) return { kind: 'general' };
  const made = a * b;
  const productShown = shape.cells.every((cell) => cell.group !== 'p' || cell.given !== null);
  if (productShown && p !== null && made !== p) return { kind: made > p ? 'too-big' : 'too-small', a, b, made, want: p };
  if (p !== null && made !== p) return { kind: 'mismatch', a, b, made };
  return { kind: 'general' };
}

/** Slips allowed in a question that is still "clean": one in a boxes question (it has four or more answers). */
export function allowance(problem: Problem): number {
  return problem.kind === 'multiply' && problem.show === 'boxes' ? 1 : 0;
}
