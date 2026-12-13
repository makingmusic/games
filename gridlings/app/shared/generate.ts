/**
 * Question generators. A stage has a Spec (what kind of question, inside
 * which limits); generate() turns a Spec, a tier and a seeded random source
 * into one Problem. The same inputs always give the same question.
 */
import { digitsOf, fromDigits, needsCarry, placeParts } from './place';
import { groupIndexes, puzzleShape, solvePuzzle, type PuzzleGroup, type PuzzleShape } from './puzzle';
import { pick, pickWeighted, randInt, shuffle, type Rng } from './rng';

/** 0 gentle, 1 normal, 2 stretch: sizes inside a stage's limits, never the kind of question. */
export type Tier = 0 | 1 | 2;

export type Spec =
  /** A times-table fact: one number from `tables`, the other from 2 to 10. */
  | { type: 'fact'; tables: number[] }
  /** A number of tens (unit 10) or hundreds (unit 100) times one digit: 30 × 4. */
  | { type: 'tens'; unit: 10 | 100; tables: number[] }
  /** Split a number by place value: 246 = 200 + ? + 6. */
  | { type: 'split'; digits: 2 | 3 }
  /** A two- or three-digit number times one digit. */
  | {
      type: 'multiply';
      aDigits: 2 | 3;
      multipliers: number[];
      /** 'none': no digit times the multiplier reaches 10. 'any': no such limit. */
      carry: 'none' | 'any';
      /** The number has exactly one zero digit (304, 320). */
      zero?: boolean;
      /** Start with the boxes open, or with only the answer box. */
      show: 'plain' | 'boxes';
      /** Draw the dots with the boxes. Keeps the number at or under `maxA`. */
      dots?: boolean;
      maxA?: number;
    }
  /** A two- or three-digit number times a two-digit number, always in boxes. */
  | { type: 'grid'; aDigits: 2 | 3 }
  /** A multiplication with digits missing (any digit may be tried). */
  | { type: 'missing'; aDigits: 2 | 3; multipliers: number[]; blanks: 1 | 2; where: PuzzleGroup[] }
  /** A multiplication whose digits are all different, with tiles to place once each. */
  | { type: 'tiles'; aDigits: 2 | 3; multipliers: number[] }
  /** One of several specs, chosen at random. `skills[i]` names the skill parts[i] trains. */
  | { type: 'mix'; parts: Spec[]; skills?: string[] };

export interface MultiplyProblem {
  kind: 'multiply';
  key: string;
  /** The skill this question trains, when a mix names one (else the stage's own). */
  skill?: string;
  a: number;
  b: number;
  answer: number;
  /** 'boxes': the boxes are open from the start. 'plain': one answer box. */
  show: 'plain' | 'boxes';
  /** What the hint opens: dots and skip counting, the tens trick, or boxes. */
  help: 'dots' | 'tens' | 'boxes';
  /** Draw the dots above the boxes. */
  dots: boolean;
}

export interface SplitProblem {
  kind: 'split';
  key: string;
  skill?: string;
  n: number;
  parts: number[];
  /** The index of the hidden part, or 'whole' when the number itself is hidden. */
  hidden: number | 'whole';
  answer: number;
}

export interface PuzzleProblem {
  kind: 'puzzle';
  key: string;
  skill?: string;
  a: number;
  b: number;
  shape: PuzzleShape;
  /** The one answer: a digit for each blank, in reading order. */
  solution: number[];
}

export type Problem = MultiplyProblem | SplitProblem | PuzzleProblem;

export interface GenerateOptions {
  /** Keys already asked this round: avoided when possible. */
  avoid?: ReadonlySet<string>;
  /** Misses per fact ("6x7"): facts missed more are asked more. */
  factMisses?: Readonly<Record<string, number>>;
}

/** The key a times-table fact is remembered under, smaller number first. */
export function factKey(a: number, b: number): string {
  return `${Math.min(a, b)}x${Math.max(a, b)}`;
}

/** The part of a sorted list a tier draws from: lower half, all of it, upper half. */
export function tierSlice(list: readonly number[], tier: Tier): number[] {
  const sorted = list.slice().sort((x, y) => x - y);
  const half = Math.ceil(sorted.length / 2);
  if (tier === 0) return sorted.slice(0, half);
  if (tier === 2) return sorted.slice(sorted.length - half);
  return sorted;
}

const TRIES = 40;

function fact(spec: Extract<Spec, { type: 'fact' }>, tier: Tier, rng: Rng, options: GenerateOptions): MultiplyProblem {
  const tables = tierSlice(spec.tables, tier);
  const others = tier === 0 ? [2, 3, 4, 5] : tier === 2 ? [4, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const pairs = tables.flatMap((t) => others.map((o) => [t, o] as const));
  const weights = pairs.map(([t, o]) => 1 + 2 * Math.min(options.factMisses?.[factKey(t, o)] ?? 0, 4));
  const [t, o] = pickWeighted(rng, pairs, weights);
  const [a, b] = rng() < 0.5 ? [t, o] : [o, t];
  return { kind: 'multiply', key: `fact:${a}x${b}`, a, b, answer: a * b, show: 'plain', help: 'dots', dots: false };
}

function tens(spec: Extract<Spec, { type: 'tens' }>, tier: Tier, rng: Rng): MultiplyProblem {
  const b = pick(rng, tierSlice(spec.tables, tier));
  const d = tier === 0 ? randInt(rng, 2, 5) : tier === 2 ? randInt(rng, 4, 9) : randInt(rng, 2, 9);
  const a = d * spec.unit;
  return { kind: 'multiply', key: `tens:${a}x${b}`, a, b, answer: a * b, show: 'plain', help: 'tens', dots: false };
}

function split(spec: Extract<Spec, { type: 'split' }>, tier: Tier, rng: Rng): SplitProblem {
  const digits = Array.from({ length: spec.digits }, () => randInt(rng, 1, 9));
  // A stretch question may hide a zero in the tens: 305 = 300 + 5.
  if (tier === 2 && spec.digits === 3 && rng() < 0.5) digits[1] = 0;
  const n = fromDigits(digits);
  const parts = placeParts(n);
  const hidden: number | 'whole' = rng() < 0.3 ? 'whole' : randInt(rng, 0, parts.length - 1);
  const answer = hidden === 'whole' ? n : parts[hidden]!;
  return { kind: 'split', key: `split:${n}:${hidden}`, n, parts, hidden, answer };
}

/** The digits a number may use at each tier when any carrying is allowed. */
function anyDigit(tier: Tier, rng: Rng): number {
  if (tier === 0) return randInt(rng, 1, 5);
  if (tier === 2) return randInt(rng, 2, 9);
  return randInt(rng, 1, 9);
}

/** A number of `aDigits` digits to multiply by the single digit b, inside the spec's rules. */
function multiplicand(
  spec: { aDigits: 2 | 3; carry: 'none' | 'any'; zero?: boolean; maxA?: number },
  b: number,
  tier: Tier,
  rng: Rng,
): number {
  let a = 0;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    let digits: number[];
    if (spec.carry === 'none') {
      const top = Math.max(1, Math.floor(9 / b));
      digits = Array.from({ length: spec.aDigits }, () => randInt(rng, 1, top));
    } else {
      digits = Array.from({ length: spec.aDigits }, () => anyDigit(tier, rng));
    }
    if (spec.zero) {
      // Exactly one zero, never first. A gentle question puts it in the ones.
      const at = tier === 0 ? spec.aDigits - 1 : randInt(rng, 1, spec.aDigits - 1);
      digits[at] = 0;
    }
    a = fromDigits(digits);
    if (spec.maxA !== undefined && a > spec.maxA) continue;
    // Normal and stretch questions with free digits should really carry.
    if (spec.carry === 'any' && tier > 0 && !needsCarry(a, b)) continue;
    return a;
  }
  if (spec.maxA !== undefined && a > spec.maxA) {
    // Unreachable for the stages we ship; keeps the rule even so.
    a = spec.carry === 'none' ? fromDigits(Array.from({ length: spec.aDigits }, () => 1)) : spec.maxA;
  }
  return a;
}

function multiply(spec: Extract<Spec, { type: 'multiply' }>, tier: Tier, rng: Rng): MultiplyProblem {
  const b = pick(rng, tierSlice(spec.multipliers, tier));
  const a = multiplicand(spec, b, tier, rng);
  return {
    kind: 'multiply',
    key: `mul:${a}x${b}`,
    a,
    b,
    answer: a * b,
    show: spec.show,
    help: 'boxes',
    dots: spec.dots === true,
  };
}

function grid(spec: Extract<Spec, { type: 'grid' }>, tier: Tier, rng: Rng): MultiplyProblem {
  let a: number;
  let b: number;
  if (spec.aDigits === 2) {
    const tensTop = [2, 3, 4][tier]!;
    a = fromDigits([randInt(rng, 1, tensTop), randInt(rng, 1, tier === 0 ? 5 : 9)]);
    b = fromDigits([tier === 2 ? randInt(rng, 1, 2) : 1, randInt(rng, 1, tier === 0 ? 5 : 9)]);
  } else {
    const top = [2, 3, 4][tier]!;
    a = fromDigits([randInt(rng, 1, top), randInt(rng, 1, top), randInt(rng, 1, top)]);
    b = fromDigits([1, randInt(rng, 1, [3, 5, 9][tier]!)]);
  }
  return { kind: 'multiply', key: `grid:${a}x${b}`, a, b, answer: a * b, show: 'boxes', help: 'boxes', dots: false };
}

function puzzleProblem(prefix: string, a: number, b: number, hidden: number[], asTiles: boolean): PuzzleProblem | null {
  const sorted = hidden.slice().sort((x, y) => x - y);
  const shape = puzzleShape(a, b, sorted, asTiles);
  const solutions = solvePuzzle(shape);
  if (solutions.length !== 1) return null;
  return { kind: 'puzzle', key: `${prefix}:${a}x${b}:${sorted.join('.')}`, a, b, shape, solution: solutions[0]! };
}

function missing(spec: Extract<Spec, { type: 'missing' }>, tier: Tier, rng: Rng): PuzzleProblem {
  for (let attempt = 0; attempt < TRIES * 3; attempt++) {
    const b = pick(rng, tierSlice(spec.multipliers, tier));
    const a = multiplicand({ aDigits: spec.aDigits, carry: 'any' }, b, tier, rng);
    const groups = groupIndexes(a, b);
    let hidden: number[];
    if (spec.blanks === 1) {
      hidden = [pick(rng, groups[pick(rng, spec.where)])];
    } else {
      // Two blanks in two different numbers where the stage allows it.
      const [first, second] = shuffle(rng, spec.where);
      const one = pick(rng, groups[first!]);
      const pool = groups[second ?? first!].filter((i) => i !== one);
      if (pool.length === 0) continue;
      hidden = [one, pick(rng, pool)];
    }
    const made = puzzleProblem('miss', a, b, hidden, false);
    if (made) return made;
  }
  // One blank in the first number always has exactly one answer.
  const b = pick(rng, spec.multipliers);
  const a = multiplicand({ aDigits: spec.aDigits, carry: 'any' }, b, tier, rng);
  const made = puzzleProblem('miss', a, b, [pick(rng, groupIndexes(a, b).a)], false);
  if (!made) throw new Error(`no missing-digit puzzle for ${a} × ${b}`);
  return made;
}

const distinctCache = new Map<string, [number, number][]>();

/** Every a × b (a of `aDigits` digits, b a multiplier) whose digits, product included, are all different. */
export function distinctDigitFacts(aDigits: 2 | 3, multipliers: readonly number[]): [number, number][] {
  const cacheKey = `${aDigits}:${multipliers.join(',')}`;
  const cached = distinctCache.get(cacheKey);
  if (cached) return cached;
  const found: [number, number][] = [];
  const low = 10 ** (aDigits - 1);
  for (const b of multipliers) {
    for (let a = low; a < low * 10; a++) {
      const all = [...digitsOf(a), ...digitsOf(b), ...digitsOf(a * b)];
      if (new Set(all).size === all.length) found.push([a, b]);
    }
  }
  distinctCache.set(cacheKey, found);
  return found;
}

function tiles(spec: Extract<Spec, { type: 'tiles' }>, tier: Tier, rng: Rng): PuzzleProblem {
  const allowed = tierSlice(spec.multipliers, tier);
  const facts = distinctDigitFacts(spec.aDigits, spec.multipliers);
  const inTier = facts.filter(([, b]) => allowed.includes(b));
  const [a, b] = pick(rng, inTier.length > 0 ? inTier : facts);
  const cells = digitsOf(a).length + digitsOf(b).length + digitsOf(a * b).length;
  const indexes = Array.from({ length: cells }, (_, i) => i);
  // Start from the tier's number of blanks; fewer if no such puzzle has one answer.
  for (let blanks = Math.min(cells, 3 + tier); blanks >= 1; blanks--) {
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const made = puzzleProblem('tiles', a, b, shuffle(rng, indexes).slice(0, blanks), true);
      if (made) return made;
    }
  }
  throw new Error(`no tile puzzle for ${a} × ${b}`);
}

function once(spec: Spec, tier: Tier, rng: Rng, options: GenerateOptions): Problem {
  switch (spec.type) {
    case 'fact':
      return fact(spec, tier, rng, options);
    case 'tens':
      return tens(spec, tier, rng);
    case 'split':
      return split(spec, tier, rng);
    case 'multiply':
      return multiply(spec, tier, rng);
    case 'grid':
      return grid(spec, tier, rng);
    case 'missing':
      return missing(spec, tier, rng);
    case 'tiles':
      return tiles(spec, tier, rng);
    case 'mix': {
      const at = randInt(rng, 0, spec.parts.length - 1);
      const problem = once(spec.parts[at]!, tier, rng, options);
      const skill = spec.skills?.[at];
      return skill ? { ...problem, skill } : problem;
    }
  }
}

/** One question for a spec. Avoids `options.avoid` when it can. */
export function generate(spec: Spec, tier: Tier, rng: Rng, options: GenerateOptions = {}): Problem {
  let problem = once(spec, tier, rng, options);
  for (let attempt = 0; attempt < TRIES && options.avoid?.has(problem.key); attempt++) {
    problem = once(spec, tier, rng, options);
  }
  return problem;
}
