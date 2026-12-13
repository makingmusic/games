/**
 * How one number question plays out on screen: typing, checking, the hint
 * ladder and the boxes. A pure reducer, so the ladder can be tested without
 * a browser. The page turns `feedback` into the buddy's words and pictures.
 *
 * Help comes as "views": different ways of seeing the same sum. The lamp
 * shows the next one each time (4 rows of 9, then 9 rows of 4, then jumps
 * on a number line...), and so does each miss, so a child who did not get
 * it one way is shown another.
 */
import { checkAnswer, diagnoseMultiply, diagnoseSplit, type Slip } from './check';
import type { MultiplyProblem, SplitProblem } from './generate';
import { areaModel, type AreaCell, type AreaModel } from './place';

/** Wrong tries on a box or a total before it is filled in for the child. */
export const TRIES_BEFORE_FILL = 3;
/** Wrong tries on a single-answer question (fact, tens, split) before it is filled in: one more, because the first only names the slip. */
export const PLAIN_TRIES_BEFORE_FILL = 4;

/** One way of seeing a sum. */
export type HelpView =
  /** Dots: `rows` rows of `cols`. `flipped` when it is the sum turned round. */
  | { kind: 'rows'; rows: number; cols: number; flipped: boolean }
  /** A number line: `times` jumps of `step`. */
  | { kind: 'jumps'; step: number; times: number }
  /** Dots with the long side broken at 5: rows × 5 and rows × (cols − 5). */
  | { kind: 'split5'; rows: number; cols: number }
  /** "3 tens × 4 = 12 tens": the lead digits c × r, counted in units of 10^zeros. */
  | { kind: 'units'; c: number; r: number; zeros: number }
  /** Sticks of ten (zeros 1) or squares of a hundred (zeros 2): `rows` rows of `perRow`. */
  | { kind: 'rods'; rows: number; perRow: number; zeros: number }
  /** value + value + ... `times` times. */
  | { kind: 'repeat'; value: number; times: number }
  /** value × 10: every digit moves one place. */
  | { kind: 'shift'; value: number }
  /** The place-value chart of a number. */
  | { kind: 'chart'; n: number }
  /** Hundred squares, ten sticks and ones for a number. */
  | { kind: 'blocks'; n: number }
  /** Adding the boxes one at a time. */
  | { kind: 'running'; values: number[] }
  /** The boxes lined up by place value, to add column by column. */
  | { kind: 'stack'; values: number[] };

function lead(n: number): number {
  return Number(String(n)[0]);
}

function zerosOf(n: number): number {
  return String(n).length - 1;
}

/**
 * The ways of seeing x × y, most direct first. x and y are each a digit
 * followed by zeros (6, 40, 200, 10): a times-table fact, or one box.
 */
export function viewsForProduct(x: number, y: number): HelpView[] {
  const c = lead(x);
  const r = lead(y);
  const zx = zerosOf(x);
  const zy = zerosOf(y);
  const zeros = zx + zy;
  if (zeros === 0) {
    // "4 × 9 means 4 lots of 9": 4 rows of 9 first, then the same dots turned round.
    const views: HelpView[] = [{ kind: 'rows', rows: c, cols: r, flipped: false }];
    if (c !== r) views.push({ kind: 'rows', rows: r, cols: c, flipped: true });
    views.push({ kind: 'jumps', step: r, times: c });
    if (Math.max(c, r) > 5 && Math.min(c, r) >= 2) views.push({ kind: 'split5', rows: Math.min(c, r), cols: Math.max(c, r) });
    return views;
  }
  const views: HelpView[] = [];
  if (y === 10) views.push({ kind: 'shift', value: x });
  views.push({ kind: 'units', c, r, zeros });
  if (zeros <= 2 && (zx === 0 || zy === 0)) {
    // One number counts the sticks in a row, the other counts the rows.
    views.push(zy === 0 ? { kind: 'rods', rows: r, perRow: c, zeros } : { kind: 'rods', rows: c, perRow: r, zeros });
  }
  if (zy === 0 && y >= 2 && y <= 5) views.push({ kind: 'repeat', value: x, times: y });
  return views;
}

export type NumericFeedback =
  | { kind: 'right' }
  | { kind: 'box-right'; cell: AreaCell; last: boolean }
  /** First wrong try at a multiplication: the likely slip. */
  | { kind: 'slip'; slip: Slip }
  /** Split question: the digit was given, not its value; or a plain miss. */
  | { kind: 'split-miss'; digit: boolean }
  /** The boxes have just been opened. */
  | { kind: 'opened' }
  /** A way of seeing the sum is now showing: after a miss, or from the lamp. */
  | { kind: 'method'; view: HelpView; after: 'miss' | 'lamp' }
  /** The answer (a box or the final one) was filled in. */
  | { kind: 'filled'; value: number; cell: AreaCell | null; final: boolean };

export interface NumericState {
  problem: MultiplyProblem | SplitProblem;
  /** The boxes for a multiplication; null for a split question. */
  model: AreaModel | null;
  boxesOpen: boolean;
  /** Which view of the active answer is showing (counts up; wraps round); -1 for none. */
  helpIndex: number;
  /** The value in each box, null until it is right (or filled in). */
  boxes: (number | null)[];
  /** The box being typed into, or -1 for the final answer. */
  active: number;
  entry: string;
  mistakes: number;
  /** Wrong tries on the active answer. */
  fieldMisses: number;
  helped: boolean;
  solved: boolean;
  feedback: NumericFeedback | null;
  /** Goes up with every wrong try, so the page can replay its wobble. */
  wrongCount: number;
}

export type NumericAction = { type: 'digit'; digit: number } | { type: 'erase' } | { type: 'check' } | { type: 'hint' };

const MAX_ENTRY = 6;

function usesBoxes(problem: MultiplyProblem | SplitProblem): boolean {
  return problem.kind === 'multiply' && problem.help === 'boxes';
}

export function startNumeric(problem: MultiplyProblem | SplitProblem): NumericState {
  const model = problem.kind === 'multiply' ? areaModel(problem.a, problem.b) : null;
  const boxesOpen = problem.kind === 'multiply' && problem.help === 'boxes' && problem.show === 'boxes';
  return {
    problem,
    model,
    boxesOpen,
    helpIndex: -1,
    boxes: model ? model.cells.map(() => null) : [],
    active: boxesOpen ? 0 : -1,
    entry: '',
    mistakes: 0,
    fieldMisses: 0,
    helped: false,
    solved: false,
    feedback: null,
    wrongCount: 0,
  };
}

/** Every way of seeing the answer being typed now. Empty when the lamp should open the boxes instead. */
export function viewsFor(state: NumericState): HelpView[] {
  const { problem, model } = state;
  if (problem.kind === 'split') return [{ kind: 'chart', n: problem.n }, { kind: 'blocks', n: problem.n }];
  if (state.boxesOpen && model) {
    if (state.active >= 0) {
      const cell = model.cells[state.active]!;
      return viewsForProduct(cell.colPart, cell.rowPart);
    }
    const values = model.cells.map((cell) => cell.product);
    return [{ kind: 'running', values }, { kind: 'stack', values }];
  }
  if (usesBoxes(problem)) return [];
  return viewsForProduct(problem.a, problem.b);
}

/** The view showing now, if any. */
export function currentView(state: NumericState): HelpView | null {
  if (state.helpIndex < 0) return null;
  const views = viewsFor(state);
  return views.length > 0 ? views[state.helpIndex % views.length]! : null;
}

/** Show the next way of seeing the active answer. */
function nextView(state: NumericState, after: 'miss' | 'lamp'): NumericState {
  const views = viewsFor(state);
  if (views.length === 0) return state;
  const helpIndex = state.helpIndex + 1;
  return { ...state, helpIndex, feedback: { kind: 'method', view: views[helpIndex % views.length]!, after } };
}

function openBoxes(state: NumericState): NumericState {
  const first = state.boxes.findIndex((value) => value === null);
  return { ...state, boxesOpen: true, active: first, entry: '', fieldMisses: 0, helpIndex: -1, feedback: { kind: 'opened' } };
}

/** Put a right (or filled-in) value in the active box and move to the next one, or to the total. */
function settleBox(state: NumericState, value: number): NumericState {
  const boxes = state.boxes.slice();
  boxes[state.active] = value;
  const next = boxes.findIndex((box) => box === null);
  return { ...state, boxes, active: next, entry: '', fieldMisses: 0, helpIndex: -1 };
}

function check(state: NumericState): NumericState {
  if (state.solved || state.entry === '') return state;
  const value = Number(state.entry);
  const { problem, model } = state;

  // A box.
  if (state.boxesOpen && state.active >= 0 && model) {
    const cell = model.cells[state.active]!;
    if (value === cell.product) {
      const settled = settleBox(state, value);
      return { ...settled, feedback: { kind: 'box-right', cell, last: settled.active === -1 } };
    }
    const misses = state.fieldMisses + 1;
    const missed = { ...state, mistakes: state.mistakes + 1, wrongCount: state.wrongCount + 1, entry: '', fieldMisses: misses };
    if (misses >= TRIES_BEFORE_FILL) {
      const settled = settleBox(missed, cell.product);
      return { ...settled, helped: true, feedback: { kind: 'filled', value: cell.product, cell, final: false } };
    }
    // Each miss shows another way of seeing this box.
    return nextView(missed, 'miss');
  }

  // The final answer.
  if (checkAnswer(problem, value)) return { ...state, solved: true, feedback: { kind: 'right' } };
  const misses = state.fieldMisses + 1;
  const missed = { ...state, mistakes: state.mistakes + 1, wrongCount: state.wrongCount + 1, entry: '', fieldMisses: misses };
  const fill = (): NumericState => ({
    ...missed,
    solved: true,
    helped: true,
    entry: String(problem.answer),
    feedback: { kind: 'filled', value: problem.answer, cell: null, final: true },
  });
  if (state.boxesOpen) {
    // The total under the boxes.
    return misses >= TRIES_BEFORE_FILL ? fill() : nextView(missed, 'miss');
  }
  if (problem.kind === 'multiply' && problem.help === 'boxes') {
    // First miss names the slip; the second opens the boxes.
    if (misses >= 2) return openBoxes(missed);
    return { ...missed, feedback: { kind: 'slip', slip: diagnoseMultiply(problem.a, problem.b, value) } };
  }
  if (misses >= PLAIN_TRIES_BEFORE_FILL) return fill();
  // First miss names the slip (unless a picture is already showing); every later one shows another way.
  if (misses >= 2 || state.helpIndex >= 0) return nextView(missed, 'miss');
  if (problem.kind === 'split') return { ...missed, feedback: { kind: 'split-miss', digit: diagnoseSplit(problem, value) === 'digit' } };
  return { ...missed, feedback: { kind: 'slip', slip: diagnoseMultiply(problem.a, problem.b, value) } };
}

export function numericReducer(state: NumericState, action: NumericAction): NumericState {
  if (state.solved) return state;
  switch (action.type) {
    case 'digit': {
      if (!Number.isInteger(action.digit) || action.digit < 0 || action.digit > 9) return state;
      if (state.entry.length >= MAX_ENTRY) return state;
      // No leading zeros: typing 0 then 5 gives 5.
      const entry = state.entry === '0' ? String(action.digit) : state.entry + String(action.digit);
      return { ...state, entry };
    }
    case 'erase':
      return { ...state, entry: state.entry.slice(0, -1) };
    case 'check':
      return check(state);
    case 'hint':
      // The lamp is free. It opens the boxes, or shows the next way of seeing the active answer.
      if (!state.boxesOpen && usesBoxes(state.problem)) return openBoxes(state);
      return nextView(state, 'lamp');
  }
}

/** The running totals of the boxes, for the "add them up" hint: [600, 720, 738]. */
export function runningSums(model: AreaModel): number[] {
  let sum = 0;
  return model.cells.map((cell) => (sum += cell.product));
}
