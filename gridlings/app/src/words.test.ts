import { describe, expect, it } from 'vitest';
import { STAGES } from '../shared/curriculum';
import { generate, type MultiplyProblem, type PuzzleProblem, type Tier } from '../shared/generate';
import { numericReducer, startNumeric, type NumericAction, type NumericState } from '../shared/numeric';
import { puzzleShape, solvePuzzle } from '../shared/puzzle';
import { puzzleReducer, startPuzzle, type PuzzleAction } from '../shared/puzzleplay';
import { mulberry32 } from '../shared/rng';
import { spoken } from './speech';
import { cheer, clueWords, numericWords, puzzleWords, skipCount, viewWords } from './words';

const multiply = (a: number, b: number, show: 'plain' | 'boxes', help: 'dots' | 'tens' | 'boxes' = 'boxes'): MultiplyProblem => ({
  kind: 'multiply', key: `mul:${a}x${b}`, a, b, answer: a * b, show, help, dots: false,
});

function answer(state: NumericState, value: number): NumericState {
  const actions: NumericAction[] = [...String(value)].map((d) => ({ type: 'digit', digit: Number(d) }));
  return [...actions, { type: 'check' } as NumericAction].reduce(numericReducer, state);
}

describe("the buddy's words for a number question", () => {
  it('asks the question, then walks through the boxes', () => {
    let state = startNumeric(multiply(246, 3, 'boxes'));
    expect(numericWords(state)).toBe('Fill the glowing box: 200 × 3.');
    state = answer(state, 600);
    expect(numericWords(state)).toBe('Yes! Fill the glowing box: 40 × 3.');
    state = answer(state, 12);
    expect(numericWords(state)).toBe('Not quite. Do 4 × 3 first. The answer is that many tens.');
    state = answer(state, 13);
    expect(numericWords(state)).toBe('Not quite. Each stick is 10. Count them: 3 rows of 4. That many tens!');
    state = answer(state, 120);
    state = answer(state, 17);
    expect(numericWords(state)).toBe('Not quite. Here are 6 rows of 3. Count in 3s: 3, 6, 9, 12, 15, …');
    state = answer(state, 19);
    expect(numericWords(state)).toBe('Not quite. Flip it round! 3 rows of 6 is the same number. Count in 6s: 6, 12, …');
    state = answer(state, 18);
    expect(numericWords(state)).toBe('All the boxes are full! Now add them together.');
    state = answer(state, 700);
    expect(numericWords(state)).toBe('Not quite. 600 + 120 = 720. Now add 18 more.');
    state = answer(state, 701);
    expect(numericWords(state)).toBe('Not quite. Line them up. Add the ones first, then the tens, then the hundreds.');
    state = answer(state, 702);
    expect(numericWords(state)).toBe('The answer is 738. You will get one like it again soon!');
  });

  it('names slips kindly', () => {
    expect(numericWords(answer(startNumeric(multiply(246, 3, 'plain')), 249))).toContain('that is 246 + 3');
    expect(numericWords(answer(startNumeric(multiply(27, 4, 'plain')), 828))).toContain('Some tens got left behind');
    expect(numericWords(answer(startNumeric(multiply(246, 3, 'plain')), 36))).toContain('The 2 in 246 means 200');
    expect(numericWords(answer(startNumeric(multiply(246, 3, 'plain')), 728))).toContain('Check the tens part');
    expect(numericWords(answer(startNumeric(multiply(4, 3, 'plain', 'dots')), 11))).toBe('Not quite. Try again, or tap the lamp to see the dots.');
  });

  it('splits the smaller number for a two-box total', () => {
    let state = startNumeric(multiply(27, 4, 'boxes'));
    state = answer(answer(state, 80), 28);
    state = answer(state, 101);
    expect(numericWords(state)).toBe('Not quite. 80 + 20 = 100. Now add 8 more.');
  });

  it('the lamp says each way of seeing 4 × 9 in its own words', () => {
    let state = startNumeric(multiply(4, 9, 'plain', 'dots'));
    const lines = [];
    for (let i = 0; i < 4; i++) {
      state = numericReducer(state, { type: 'hint' });
      lines.push(numericWords(state));
    }
    expect(lines).toEqual([
      'Here are 4 rows of 9. Count in 9s: 9, 18, 27, …',
      'Another way! Flip it round! 9 rows of 4 is the same number. Count in 4s: 4, 8, 12, 16, 20, 24, 28, 32, …',
      'Another way! Hop along the line: 4 hops of 9. Where do you land?',
      'Another way! Break 9 into 5 and 4. 4 × 5 = 20 and 4 × 4 = 16. Add them!',
    ]);
  });

  it('has words for every other picture', () => {
    expect(viewWords({ kind: 'rods', rows: 3, perRow: 2, zeros: 2 })).toBe('Each square is 100. Count them: 3 rows of 2. That many hundreds!');
    expect(viewWords({ kind: 'repeat', value: 30, times: 4 })).toBe('It is 30 + 30 + 30 + 30. Add them up.');
    expect(viewWords({ kind: 'shift', value: 400 })).toBe('Times 10 is a trick: every digit moves one place. Write 400 with a zero on the end.');
    expect(viewWords({ kind: 'blocks', n: 246 })).toBe('246 is 2 big squares of 100, 4 sticks of 10 and 6 ones.');
    expect(viewWords({ kind: 'blocks', n: 110 })).toBe('110 is 1 big square of 100 and 1 stick of 10.');
    expect(viewWords({ kind: 'jumps', step: 7, times: 1 })).toBe('Hop along the line: 1 hop of 7. Where do you land?');
    expect(skipCount(3, 1)).toBe('…');
    expect(cheer('a')).toBe(cheer('a'));
  });

  it('never says "wrong", "undefined" or "NaN", whatever happens', () => {
    for (const stage of STAGES) {
      for (let seed = 1; seed <= 40; seed++) {
        const problem = generate(stage.spec, (seed % 3) as Tier, mulberry32(seed));
        const lines: string[] = [];
        if (problem.kind === 'puzzle') {
          let state = startPuzzle(problem);
          const actions: PuzzleAction[] = [{ type: 'check' }, { type: 'hint' }];
          for (let i = 0; i < 12 && !state.solved; i++) {
            state = puzzleReducer(state, actions[i] ?? (i % 2 ? { type: 'check' } : problem.shape.tiles ? { type: 'tile', tile: (i / 2) % problem.shape.tiles.length } : { type: 'digit', digit: (seed + i) % 10 }));
            lines.push(puzzleWords(state));
          }
        } else {
          let state = startNumeric(problem);
          lines.push(numericWords(state));
          for (let i = 0; i < 30 && !state.solved; i++) {
            state = i === 3 ? numericReducer(state, { type: 'hint' }) : answer(state, 1 + ((seed * 7 + i) % 9));
            lines.push(numericWords(state));
          }
        }
        for (const line of lines) expect(line, `${stage.id} ${problem.key}`).not.toMatch(/wrong|undefined|NaN|null/i);
      }
    }
  });
});

describe("the buddy's words for a puzzle", () => {
  const puzzle = (a: number, b: number, hidden: number[]): PuzzleProblem => {
    const shape = puzzleShape(a, b, hidden, false);
    return { kind: 'puzzle', key: 'p', a, b, shape, solution: solvePuzzle(shape)[0]! };
  };

  it('says too big, and gives a clue that is true', () => {
    // 4_ × 3 = 135, with the ones digit lost.
    const tries: PuzzleAction[] = [{ type: 'digit', digit: 7 }, { type: 'check' }];
    let state = tries.reduce(puzzleReducer, startPuzzle(puzzle(45, 3, [1])));
    expect(puzzleWords(state)).toBe('47 × 3 makes 141. We need 135. Too big! Try a smaller digit.');
    state = puzzleReducer(state, { type: 'check' });
    // The clue leaves the child's wrong 7 out.
    expect(puzzleWords(state)).toBe('47 × 3 makes 141. We need 135. Too big! Try a smaller digit. Clue: look at the last digits. ? × 3 must end in 5.');
  });

  it('gives a different clue when the last digits are all showing', () => {
    let state = puzzleReducer(startPuzzle(puzzle(234, 3, [1])), { type: 'hint' });
    expect(puzzleWords(state)).toBe('Clue: try 5 first. Too big? Go lower. Too small? Go higher.');
    state = puzzleReducer(state, { type: 'hint' });
    expect(puzzleWords(state)).toBe('Clue: go up or down one digit at a time, and watch for too big or too small.');
    expect(clueWords({ kind: 'boxes', a: 234, b: 3 })).toBe('Clue: you can see both numbers. Work out 234 × 3 with boxes.');
    expect(clueWords({ kind: 'swap' })).toBe('Clue: swap two tiles and check again. The last digits must fit.');
  });
});

describe('reading aloud', () => {
  it('says the signs as words', () => {
    expect(spoken('What is 246 × 3?')).toBe('What is 246 times 3?');
    expect(spoken('2_4 × 3 = 702')).toBe('2 blank 4 times 3 equals 702');
  });
});
