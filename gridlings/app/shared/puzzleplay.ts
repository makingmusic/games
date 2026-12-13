/**
 * How one puzzle plays out on screen: filling blanks from the keypad or from
 * tiles, checking, clues, and revealing a blank after three misses. A pure
 * reducer; the page turns `feedback` into the buddy's words.
 */
import { puzzleFeedback, type PuzzleFeedback } from './check';
import type { PuzzleProblem } from './generate';
import { blankIndexes, checkPuzzle, type PuzzleGroup } from './puzzle';

/** Wrong checks before each further one reveals a blank. */
export const CHECKS_BEFORE_REVEAL = 3;

/** One way of getting unstuck. The lamp gives the next one each time. */
export type PuzzleClue =
  /** The last digits must agree: a's × b's ends in p's ("?" for one still to find). */
  | { kind: 'ones'; a: string; b: string; p: string }
  /** Both numbers are showing: just multiply them, with boxes. */
  | { kind: 'boxes'; a: number; b: number }
  /** One digit to find: start in the middle and let too big / too small steer. */
  | { kind: 'middle' }
  /** Go up or down one digit at a time. */
  | { kind: 'step' }
  /** Tiles: swap two and look again. */
  | { kind: 'swap' };

export type PuzzlePlayFeedback =
  | { kind: 'right' }
  | { kind: 'wrong'; detail: PuzzleFeedback; clue: PuzzleClue | null }
  | { kind: 'clue'; clue: PuzzleClue }
  | { kind: 'fill-all' }
  | { kind: 'revealed'; digit: number; done: boolean };

export interface PuzzlePlay {
  problem: PuzzleProblem;
  /** The digit in each blank (reading order), null when empty. */
  fill: (number | null)[];
  /** Tile puzzles: which tile (index into the tiles) sits in each blank. */
  tileAt: (number | null)[];
  /** Blanks that were revealed and can no longer be changed. */
  locked: boolean[];
  /** The blank the next digit goes into. */
  active: number;
  /** Which clue was given last (counts up; wraps round); -1 for none yet. */
  clueIndex: number;
  mistakes: number;
  helped: boolean;
  solved: boolean;
  feedback: PuzzlePlayFeedback | null;
  wrongCount: number;
}

export type PuzzleAction =
  | { type: 'digit'; digit: number }
  | { type: 'tile'; tile: number }
  | { type: 'select'; blank: number }
  | { type: 'erase' }
  | { type: 'check' }
  | { type: 'hint' };

export function startPuzzle(problem: PuzzleProblem): PuzzlePlay {
  const blanks = blankIndexes(problem.shape).length;
  return {
    problem,
    fill: Array.from({ length: blanks }, () => null),
    tileAt: Array.from({ length: blanks }, () => null),
    locked: Array.from({ length: blanks }, () => false),
    active: 0,
    clueIndex: -1,
    mistakes: 0,
    helped: false,
    solved: false,
    feedback: null,
    wrongCount: 0,
  };
}

/** The next empty blank after `from` (wrapping), or `from` itself when none is empty. */
function nextEmpty(fill: readonly (number | null)[], locked: readonly boolean[], from: number): number {
  for (let step = 1; step <= fill.length; step++) {
    const at = (from + step) % fill.length;
    if (fill[at] === null && !locked[at]) return at;
  }
  return from;
}

function place(state: PuzzlePlay, digit: number, tile: number | null): PuzzlePlay {
  if (state.locked[state.active]) return state;
  const fill = state.fill.slice();
  const tileAt = state.tileAt.slice();
  fill[state.active] = digit;
  tileAt[state.active] = tile;
  return { ...state, fill, tileAt, active: nextEmpty(fill, state.locked, state.active), feedback: null };
}

function clear(state: PuzzlePlay, blank: number): PuzzlePlay {
  const fill = state.fill.slice();
  const tileAt = state.tileAt.slice();
  fill[blank] = null;
  tileAt[blank] = null;
  return { ...state, fill, tileAt, active: blank };
}

/** Fill one wrong or empty blank with its true digit and lock it. */
function reveal(state: PuzzlePlay): PuzzlePlay {
  const { solution, shape } = state.problem;
  const at = state.fill.findIndex((digit, i) => !state.locked[i] && digit !== solution[i]);
  if (at < 0) return state;
  const digit = solution[at]!;
  const fill = state.fill.slice();
  const tileAt = state.tileAt.slice();
  const locked = state.locked.slice();
  if (shape.tiles) {
    // Take the tile with that digit: a free one, else one from another open blank.
    const free = shape.tiles.findIndex((tile, i) => tile === digit && !tileAt.includes(i));
    let tile = free;
    if (tile < 0) {
      const holder = tileAt.findIndex((held, i) => held !== null && !locked[i] && i !== at && shape.tiles![held] === digit);
      if (holder >= 0) {
        tile = tileAt[holder]!;
        fill[holder] = null;
        tileAt[holder] = null;
      }
    }
    tileAt[at] = tile >= 0 ? tile : null;
  }
  fill[at] = digit;
  locked[at] = true;
  const solved = fill.every((value, i) => value === solution[i]);
  // Next: an empty blank if there is one, else a blank that is still wrong.
  const empty = fill.findIndex((value, i) => value === null && !locked[i]);
  const wrong = fill.findIndex((value, i) => !locked[i] && value !== solution[i]);
  return {
    ...state,
    fill,
    tileAt,
    locked,
    active: empty >= 0 ? empty : wrong >= 0 ? wrong : at,
    helped: true,
    solved,
    feedback: { kind: 'revealed', digit, done: solved },
  };
}

export function puzzleReducer(state: PuzzlePlay, action: PuzzleAction): PuzzlePlay {
  if (state.solved) return state;
  const tiles = state.problem.shape.tiles;
  switch (action.type) {
    case 'digit': {
      if (tiles || !Number.isInteger(action.digit) || action.digit < 0 || action.digit > 9) return state;
      return place(state, action.digit, null);
    }
    case 'tile': {
      if (!tiles || tiles[action.tile] === undefined || state.tileAt.includes(action.tile)) return state;
      return place(state, tiles[action.tile]!, action.tile);
    }
    case 'select': {
      if (state.fill[action.blank] === undefined || state.locked[action.blank]) return state;
      // Tapping a filled blank empties it (a tile goes back to the tray).
      if (state.fill[action.blank] !== null) return { ...clear(state, action.blank), feedback: null };
      return { ...state, active: action.blank };
    }
    case 'erase': {
      if (state.fill[state.active] !== null && !state.locked[state.active]) return clear(state, state.active);
      for (let at = state.fill.length - 1; at >= 0; at--) {
        if (state.fill[at] !== null && !state.locked[at]) return clear(state, at);
      }
      return state;
    }
    case 'check': {
      if (state.fill.some((digit) => digit === null)) return { ...state, feedback: { kind: 'fill-all' } };
      if (checkPuzzle(state.problem.shape, state.fill)) return { ...state, solved: true, feedback: { kind: 'right' } };
      const mistakes = state.mistakes + 1;
      const missed = { ...state, mistakes, wrongCount: state.wrongCount + 1 };
      if (mistakes >= CHECKS_BEFORE_REVEAL) return reveal(missed);
      const detail = puzzleFeedback(state.problem.shape, state.fill);
      // The second miss comes with a clue: the next one the child has not seen.
      if (mistakes < 2) return { ...missed, feedback: { kind: 'wrong', detail, clue: null } };
      const clues = puzzleClues(missed);
      const clueIndex = missed.clueIndex + 1;
      return { ...missed, clueIndex, feedback: { kind: 'wrong', detail, clue: clues[clueIndex % clues.length]! } };
    }
    case 'hint': {
      const clues = puzzleClues(state);
      const clueIndex = state.clueIndex + 1;
      return { ...state, clueIndex, feedback: { kind: 'clue', clue: clues[clueIndex % clues.length]! } };
    }
  }
}

/**
 * The last digit of each number as the puzzle gives it ("?" for a blank the
 * child still has to find), for the ones-digit clue. The child's own tries
 * are left out: a clue built on a wrong try would be false.
 */
export function onesDigits(state: PuzzlePlay): Record<PuzzleGroup, string> {
  const last: Record<PuzzleGroup, string> = { a: '?', b: '?', p: '?' };
  let blank = 0;
  for (const cell of state.problem.shape.cells) {
    let digit = cell.given;
    if (cell.given === null) {
      digit = state.locked[blank] ? (state.fill[blank] ?? null) : null;
      blank++;
    }
    last[cell.group] = digit === null ? '?' : String(digit);
  }
  return last;
}

/** The clues that fit this puzzle as it stands, most useful first. Never empty. */
export function puzzleClues(state: PuzzlePlay): PuzzleClue[] {
  const { shape } = state.problem;
  const clues: PuzzleClue[] = [];
  const ones = onesDigits(state);
  if (ones.a === '?' || ones.b === '?' || ones.p === '?') clues.push({ kind: 'ones', ...ones });
  let blank = 0;
  const open: PuzzleGroup[] = [];
  for (const cell of shape.cells) {
    if (cell.given === null && !state.locked[blank++]) open.push(cell.group);
  }
  if (open.length > 0 && open.every((group) => group === 'p')) clues.push({ kind: 'boxes', a: state.problem.a, b: state.problem.b });
  if (shape.tiles) clues.push({ kind: 'swap' });
  else {
    if (open.length === 1 && open[0] !== 'p') clues.push({ kind: 'middle' });
    clues.push({ kind: 'step' });
  }
  return clues;
}
