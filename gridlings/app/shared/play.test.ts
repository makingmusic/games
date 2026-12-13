import { describe, expect, it } from 'vitest';
import type { MultiplyProblem, PuzzleProblem, SplitProblem } from './generate';
import { currentView, numericReducer, runningSums, startNumeric, viewsFor, viewsForProduct, type NumericAction, type NumericState } from './numeric';
import { areaModel } from './place';
import { puzzleShape, solvePuzzle } from './puzzle';
import { onesDigits, puzzleClues, puzzleReducer, startPuzzle, type PuzzleAction, type PuzzlePlay } from './puzzleplay';

const multiply = (a: number, b: number, show: 'plain' | 'boxes', help: 'dots' | 'tens' | 'boxes' = 'boxes'): MultiplyProblem => ({
  kind: 'multiply', key: `mul:${a}x${b}`, a, b, answer: a * b, show, help, dots: false,
});

/** Type a number and press check. */
function answer(state: NumericState, value: number): NumericState {
  const actions: NumericAction[] = [...String(value)].map((d) => ({ type: 'digit', digit: Number(d) }));
  return [...actions, { type: 'check' } as NumericAction].reduce(numericReducer, state);
}

describe('a plain multiplication', () => {
  it('is solved clean by the right answer', () => {
    const state = answer(startNumeric(multiply(246, 3, 'plain')), 738);
    expect(state).toMatchObject({ solved: true, mistakes: 0, helped: false, feedback: { kind: 'right' } });
  });

  it('types left to right, rubs out, and ignores a leading zero', () => {
    let state = startNumeric(multiply(246, 3, 'plain'));
    for (const digit of [0, 7, 3, 9]) state = numericReducer(state, { type: 'digit', digit });
    expect(state.entry).toBe('739');
    state = numericReducer(state, { type: 'erase' });
    expect(state.entry).toBe('73');
    for (let i = 0; i < 10; i++) state = numericReducer(state, { type: 'digit', digit: 1 });
    expect(state.entry).toHaveLength(6);
    expect(numericReducer(startNumeric(multiply(246, 3, 'plain')), { type: 'check' }).mistakes).toBe(0);
  });

  it('names the slip first, then opens the boxes', () => {
    let state = answer(startNumeric(multiply(246, 3, 'plain')), 249);
    expect(state).toMatchObject({ solved: false, mistakes: 1, boxesOpen: false, feedback: { kind: 'slip', slip: { kind: 'added' } } });
    state = answer(state, 700);
    expect(state).toMatchObject({ mistakes: 2, boxesOpen: true, active: 0, feedback: { kind: 'opened' } });
    // Now the boxes: 600, 120, 18, then the total.
    state = answer(state, 600);
    expect(state).toMatchObject({ active: 1, boxes: [600, null, null], feedback: { kind: 'box-right', last: false } });
    state = answer(state, 120);
    state = answer(state, 18);
    expect(state).toMatchObject({ active: -1, boxes: [600, 120, 18], feedback: { kind: 'box-right', last: true } });
    state = answer(state, 738);
    expect(state).toMatchObject({ solved: true, mistakes: 2, helped: false });
  });

  it('the lamp opens the boxes for free', () => {
    const state = numericReducer(startNumeric(multiply(246, 3, 'plain')), { type: 'hint' });
    expect(state).toMatchObject({ boxesOpen: true, active: 0, mistakes: 0, helped: false });
  });
});

describe('a boxes question', () => {
  it('starts in the first box and ends on the total', () => {
    let state = startNumeric(multiply(23, 14, 'boxes'));
    expect(state).toMatchObject({ boxesOpen: true, active: 0 });
    for (const value of [200, 30, 80, 12]) state = answer(state, value);
    expect(state.active).toBe(-1);
    expect(answer(state, 322)).toMatchObject({ solved: true, mistakes: 0 });
  });

  it('shows a wrong box two different ways, then fills it in and counts the question as helped', () => {
    let state = startNumeric(multiply(246, 3, 'boxes'));
    state = answer(state, 60);
    expect(state).toMatchObject({ active: 0, mistakes: 1, feedback: { kind: 'method', after: 'miss', view: { kind: 'units', c: 2, r: 3, zeros: 2 } } });
    state = answer(state, 6);
    // The second miss shows it another way: three rows of two hundred-squares.
    expect(state.feedback).toEqual({ kind: 'method', after: 'miss', view: { kind: 'rods', rows: 3, perRow: 2, zeros: 2 } });
    state = answer(state, 66);
    expect(state).toMatchObject({ active: 1, boxes: [600, null, null], helped: true, mistakes: 3, feedback: { kind: 'filled', value: 600, final: false } });
    // A new box starts with no picture.
    expect(state.helpIndex).toBe(-1);
    expect(currentView(state)).toBeNull();
  });

  it('hints twice at a wrong total, then fills it in', () => {
    let state = startNumeric(multiply(246, 3, 'boxes'));
    for (const value of [600, 120, 18]) state = answer(state, value);
    state = answer(state, 730);
    expect(state.feedback).toEqual({ kind: 'method', after: 'miss', view: { kind: 'running', values: [600, 120, 18] } });
    state = answer(state, 731);
    expect(state.feedback).toEqual({ kind: 'method', after: 'miss', view: { kind: 'stack', values: [600, 120, 18] } });
    state = answer(state, 732);
    expect(state).toMatchObject({ solved: true, helped: true, entry: '738', feedback: { kind: 'filled', value: 738, final: true } });
  });

  it('the lamp shows the active box a new way each time, without a penalty', () => {
    let state = numericReducer(startNumeric(multiply(246, 3, 'boxes')), { type: 'hint' });
    expect(state).toMatchObject({ mistakes: 0, helped: false, feedback: { kind: 'method', after: 'lamp', view: { kind: 'units' } } });
    state = numericReducer(state, { type: 'hint' });
    expect(currentView(state)).toEqual({ kind: 'rods', rows: 3, perRow: 2, zeros: 2 });
    state = numericReducer(state, { type: 'hint' });
    expect(currentView(state)).toEqual({ kind: 'repeat', value: 200, times: 3 });
    // And round again.
    expect(currentView(numericReducer(state, { type: 'hint' }))).toMatchObject({ kind: 'units' });
  });

  it('gives running sums for the adding hint', () => {
    expect(runningSums(areaModel(246, 3))).toEqual([600, 720, 738]);
  });
});

describe('facts, tens and splits', () => {
  it('a fact: the slip, then rows of dots, then the same dots turned round, then filled in', () => {
    let state = answer(startNumeric(multiply(4, 3, 'plain', 'dots')), 7);
    expect(state.feedback).toEqual({ kind: 'slip', slip: { kind: 'added' } });
    expect(currentView(state)).toBeNull();
    state = answer(state, 13);
    expect(state).toMatchObject({ boxesOpen: false, feedback: { kind: 'method', after: 'miss', view: { kind: 'rows', rows: 4, cols: 3, flipped: false } } });
    state = answer(state, 14);
    expect(state.feedback).toEqual({ kind: 'method', after: 'miss', view: { kind: 'rows', rows: 3, cols: 4, flipped: true } });
    state = answer(state, 15);
    expect(state).toMatchObject({ solved: true, helped: true, entry: '12', mistakes: 4 });
  });

  it('the lamp walks through every way of seeing 4 × 9: 4 rows of 9, 9 rows of 4, hops, break at 5', () => {
    let state = startNumeric(multiply(4, 9, 'plain', 'dots'));
    const seen = [];
    for (let i = 0; i < 5; i++) {
      state = numericReducer(state, { type: 'hint' });
      seen.push(currentView(state));
    }
    expect(seen).toEqual([
      { kind: 'rows', rows: 4, cols: 9, flipped: false },
      { kind: 'rows', rows: 9, cols: 4, flipped: true },
      { kind: 'jumps', step: 9, times: 4 },
      { kind: 'split5', rows: 4, cols: 9 },
      { kind: 'rows', rows: 4, cols: 9, flipped: false },
    ]);
    expect(state).toMatchObject({ mistakes: 0, helped: false });
    // After the lamp, a miss goes straight to the next way: the slip sentence would hide the picture.
    state = answer(numericReducer(startNumeric(multiply(4, 9, 'plain', 'dots')), { type: 'hint' }), 30);
    expect(state.feedback).toMatchObject({ kind: 'method', after: 'miss', view: { kind: 'rows', flipped: true } });
  });

  it('a fact answered right after the dots is not "helped"', () => {
    let state = numericReducer(startNumeric(multiply(4, 3, 'plain', 'dots')), { type: 'hint' });
    expect(state).toMatchObject({ helpIndex: 0, feedback: { kind: 'method', after: 'lamp', view: { kind: 'rows' } } });
    state = answer(state, 12);
    expect(state).toMatchObject({ solved: true, helped: false, mistakes: 0 });
  });

  it('the tens trick comes on the second miss, then sticks of ten, then adding', () => {
    let state = answer(startNumeric(multiply(30, 4, 'plain', 'tens')), 12);
    expect(state.feedback).toEqual({ kind: 'slip', slip: { kind: 'place-value' } });
    state = answer(state, 34);
    expect(state.feedback).toEqual({ kind: 'method', after: 'miss', view: { kind: 'units', c: 3, r: 4, zeros: 1 } });
    state = numericReducer(state, { type: 'hint' });
    expect(currentView(state)).toEqual({ kind: 'rods', rows: 4, perRow: 3, zeros: 1 });
    state = numericReducer(state, { type: 'hint' });
    expect(currentView(state)).toEqual({ kind: 'repeat', value: 30, times: 4 });
  });

  it('a split: says when the digit was given for its value, then shows the chart, then blocks', () => {
    const problem: SplitProblem = { kind: 'split', key: 'k', n: 246, parts: [200, 40, 6], hidden: 1, answer: 40 };
    let state = answer(startNumeric(problem), 4);
    expect(state.feedback).toEqual({ kind: 'split-miss', digit: true });
    state = answer(state, 41);
    expect(state.feedback).toEqual({ kind: 'method', after: 'miss', view: { kind: 'chart', n: 246 } });
    expect(currentView(numericReducer(state, { type: 'hint' }))).toEqual({ kind: 'blocks', n: 246 });
    expect(answer(state, 40)).toMatchObject({ solved: true, helped: false, mistakes: 2 });
  });

  it('knows the ways of seeing each kind of box', () => {
    // A square fact is not flipped: 7 rows of 7 is the same picture.
    expect(viewsForProduct(7, 7).map((view) => view.kind)).toEqual(['rows', 'jumps', 'split5']);
    // Small facts are not broken at 5.
    expect(viewsForProduct(3, 4).map((view) => view.kind)).toEqual(['rows', 'rows', 'jumps']);
    // Times 10 has its own trick; no sticks when both numbers end in zero.
    expect(viewsForProduct(400, 10)).toEqual([{ kind: 'shift', value: 400 }, { kind: 'units', c: 4, r: 1, zeros: 3 }]);
    // 3 × 20 is three rows of two sticks.
    expect(viewsForProduct(3, 20)).toEqual([{ kind: 'units', c: 3, r: 2, zeros: 1 }, { kind: 'rods', rows: 3, perRow: 2, zeros: 1 }]);
    // A plain three-digit question has no picture of its own: the lamp opens the boxes.
    expect(viewsFor(startNumeric(multiply(246, 3, 'plain')))).toEqual([]);
    // Every view list is non-empty for every box of every size we ask.
    for (const x of [2, 9, 20, 90, 100, 900]) for (const y of [2, 9, 10, 20]) expect(viewsForProduct(x, y).length).toBeGreaterThan(0);
  });

  it('nothing changes once solved', () => {
    const solved = answer(startNumeric(multiply(4, 3, 'plain', 'dots')), 12);
    expect(numericReducer(solved, { type: 'digit', digit: 5 })).toBe(solved);
    expect(numericReducer(solved, { type: 'hint' })).toBe(solved);
  });
});

function puzzle(a: number, b: number, hidden: number[], tiles: boolean): PuzzleProblem {
  const shape = puzzleShape(a, b, hidden, tiles);
  const solutions = solvePuzzle(shape);
  if (solutions.length !== 1) throw new Error('test puzzle is not unique');
  return { kind: 'puzzle', key: 'p', a, b, shape, solution: solutions[0]! };
}

const run = (state: PuzzlePlay, actions: PuzzleAction[]) => actions.reduce(puzzleReducer, state);

describe('a missing-digit puzzle', () => {
  const lost = puzzle(234, 3, [1], false);

  it('is solved by the one digit that fits', () => {
    const state = run(startPuzzle(lost), [{ type: 'digit', digit: 3 }, { type: 'check' }]);
    expect(state).toMatchObject({ solved: true, mistakes: 0, helped: false, feedback: { kind: 'right' } });
  });

  it('asks for every blank before checking', () => {
    const state = run(startPuzzle(lost), [{ type: 'check' }]);
    expect(state).toMatchObject({ mistakes: 0, feedback: { kind: 'fill-all' } });
  });

  it('says too big, adds the clue on the second miss, reveals on the third', () => {
    let state = run(startPuzzle(lost), [{ type: 'digit', digit: 5 }, { type: 'check' }]);
    expect(state).toMatchObject({ mistakes: 1, feedback: { kind: 'wrong', clue: null, detail: { kind: 'too-big', made: 762, want: 702 } } });
    state = run(state, [{ type: 'select', blank: 0 }, { type: 'digit', digit: 1 }, { type: 'check' }]);
    expect(state).toMatchObject({ mistakes: 2, clueIndex: 0, feedback: { kind: 'wrong', clue: { kind: 'middle' }, detail: { kind: 'too-small' } } });
    state = run(state, [{ type: 'erase' }, { type: 'digit', digit: 9 }, { type: 'check' }]);
    expect(state).toMatchObject({ solved: true, helped: true, fill: [3], locked: [true], feedback: { kind: 'revealed', digit: 3, done: true } });
  });

  it('moves through two blanks and can change one', () => {
    // 2_4 × 3 = 70_ has one answer (3 and 2). 2_4 × 3 = 7_2 would have four.
    expect(solvePuzzle(puzzleShape(234, 3, [1, 5], false))).toHaveLength(4);
    const two = puzzle(234, 3, [1, 6], false);
    let state = run(startPuzzle(two), [{ type: 'digit', digit: 3 }]);
    expect(state).toMatchObject({ fill: [3, null], active: 1 });
    state = run(state, [{ type: 'digit', digit: 9 }, { type: 'select', blank: 1 }]);
    expect(state).toMatchObject({ fill: [3, null], active: 1 });
    expect(run(state, [{ type: 'digit', digit: 2 }, { type: 'check' }]).solved).toBe(true);
  });

  it('reveals one blank at a time and leaves the rest to the child', () => {
    const two = puzzle(234, 3, [1, 6], false);
    const wrong: PuzzleAction[] = [{ type: 'check' }];
    let state = run(startPuzzle(two), [{ type: 'digit', digit: 9 }, { type: 'digit', digit: 9 }, ...wrong, ...wrong, ...wrong]);
    expect(state).toMatchObject({ solved: false, helped: true, fill: [3, 9], locked: [true, false], active: 1 });
    // A locked blank cannot be changed.
    expect(run(state, [{ type: 'select', blank: 0 }])).toBe(state);
    state = run(state, [{ type: 'select', blank: 1 }, { type: 'digit', digit: 2 }, { type: 'check' }]);
    expect(state.solved).toBe(true);
  });

  it('gives the ones digits for the clue', () => {
    expect(onesDigits(startPuzzle(puzzle(234, 3, [2], false)))).toEqual({ a: '?', b: '3', p: '2' });
    // A wrong try is never part of the clue; a revealed digit is.
    const tried = run(startPuzzle(puzzle(234, 3, [2], false)), [{ type: 'digit', digit: 7 }]);
    expect(onesDigits(tried)).toEqual({ a: '?', b: '3', p: '2' });
    const revealed = run(tried, [{ type: 'check' }, { type: 'check' }, { type: 'check' }]);
    expect(onesDigits(revealed)).toEqual({ a: '4', b: '3', p: '2' });
    expect(run(startPuzzle(lost), [{ type: 'hint' }])).toMatchObject({ mistakes: 0, feedback: { kind: 'clue', clue: { kind: 'middle' } } });
  });

  it('gives a different clue each time the lamp is tapped', () => {
    // 2_4 × 3 = 702: every last digit is showing, so the ones clue would say nothing.
    expect(puzzleClues(startPuzzle(lost))).toEqual([{ kind: 'middle' }, { kind: 'step' }]);
    const hint: PuzzleAction = { type: 'hint' };
    const kinds = [1, 2, 3].map((n) => run(startPuzzle(lost), Array.from({ length: n }, () => hint)).feedback);
    expect(kinds).toEqual([
      { kind: 'clue', clue: { kind: 'middle' } },
      { kind: 'clue', clue: { kind: 'step' } },
      { kind: 'clue', clue: { kind: 'middle' } },
    ]);
    // 234 × 3 = 70_: both numbers are showing, so "use boxes" is a clue.
    expect(puzzleClues(startPuzzle(puzzle(234, 3, [6], false)))).toEqual([
      { kind: 'ones', a: '4', b: '3', p: '?' },
      { kind: 'boxes', a: 234, b: 3 },
      { kind: 'step' },
    ]);
    // Tiles: the ones clue, then "swap two".
    expect(puzzleClues(startPuzzle(puzzle(17, 4, [0, 1, 3], true))).map((clue) => clue.kind)).toEqual(['ones', 'swap']);
  });
});

describe('a tile puzzle', () => {
  // _ _ × 4 = _ 8 with tiles 1, 7, 6.
  const tiles = puzzle(17, 4, [0, 1, 3], true);

  it('places each tile once and takes one back on a tap', () => {
    expect(tiles.shape.tiles).toEqual([1, 7, 6]);
    let state = run(startPuzzle(tiles), [{ type: 'tile', tile: 1 }, { type: 'tile', tile: 1 }]);
    expect(state).toMatchObject({ fill: [7, null, null], tileAt: [1, null, null], active: 1 });
    state = run(state, [{ type: 'tile', tile: 0 }, { type: 'tile', tile: 2 }, { type: 'check' }]);
    expect(state).toMatchObject({ solved: false, mistakes: 1 });
    state = run(state, [{ type: 'select', blank: 0 }, { type: 'select', blank: 1 }]);
    expect(state).toMatchObject({ fill: [null, null, 6], tileAt: [null, null, 2] });
    state = run(state, [{ type: 'tile', tile: 1 }, { type: 'tile', tile: 0 }, { type: 'check' }]);
    // Blank 1 was active, so 7 went there and 1 wrapped round to blank 0: 17 × 4 = 68.
    expect(state).toMatchObject({ fill: [1, 7, 6], solved: true, helped: false });
  });

  it('ignores digits from a keyboard', () => {
    const state = startPuzzle(tiles);
    expect(puzzleReducer(state, { type: 'digit', digit: 1 })).toBe(state);
  });

  it('a reveal takes its tile back from the blank that held it', () => {
    let state = run(startPuzzle(tiles), [{ type: 'tile', tile: 2 }, { type: 'tile', tile: 0 }, { type: 'tile', tile: 1 }]);
    expect(state.fill).toEqual([6, 1, 7]);
    state = run(state, [{ type: 'check' }, { type: 'check' }, { type: 'check' }]);
    // Blank 0 is revealed as 1; the tile 1 leaves blank 1.
    expect(state).toMatchObject({ fill: [1, null, 7], tileAt: [0, null, 1], locked: [true, false, false], active: 1, helped: true });
    const used = state.tileAt.filter((tile) => tile !== null);
    expect(new Set(used).size).toBe(used.length);
  });
});
