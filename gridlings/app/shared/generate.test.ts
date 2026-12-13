import { describe, expect, it } from 'vitest';
import { checkAnswer } from './check';
import { STAGES, stageById } from './curriculum';
import { distinctDigitFacts, factKey, generate, tierSlice, type Problem, type Spec, type Tier } from './generate';
import { digitsOf, needsCarry, placeParts } from './place';
import { blankIndexes, checkPuzzle, type PuzzleShape } from './puzzle';
import { mulberry32 } from './rng';

const TIERS: Tier[] = [0, 1, 2];
const SEEDS = 300;

/** Every spec a stage can draw from (a mix's parts, flattened). */
function leaves(spec: Spec): Spec[] {
  return spec.type === 'mix' ? spec.parts.flatMap(leaves) : [spec];
}

/** Does this question obey this (non-mix) spec? Written from the plan's table, not from the generator. */
function obeys(spec: Spec, problem: Problem): boolean {
  switch (spec.type) {
    case 'fact': {
      if (problem.kind !== 'multiply' || problem.help !== 'dots') return false;
      const { a, b } = problem;
      const inTable = (t: number, o: number) => spec.tables.includes(t) && o >= 2 && o <= 10;
      return (inTable(a, b) || inTable(b, a)) && problem.answer === a * b;
    }
    case 'tens': {
      if (problem.kind !== 'multiply' || problem.help !== 'tens') return false;
      const d = problem.a / spec.unit;
      return Number.isInteger(d) && d >= 2 && d <= 9 && spec.tables.includes(problem.b);
    }
    case 'split': {
      if (problem.kind !== 'split') return false;
      if (digitsOf(problem.n).length !== spec.digits) return false;
      if (problem.parts.join() !== placeParts(problem.n).join()) return false;
      return problem.hidden === 'whole' ? problem.answer === problem.n : problem.answer === problem.parts[problem.hidden];
    }
    case 'multiply': {
      if (problem.kind !== 'multiply' || problem.help !== 'boxes' || problem.show !== spec.show) return false;
      const digits = digitsOf(problem.a);
      if (digits.length !== spec.aDigits || !spec.multipliers.includes(problem.b)) return false;
      if (spec.carry === 'none' && needsCarry(problem.a, problem.b)) return false;
      const zeros = digits.filter((d) => d === 0).length;
      if (zeros !== (spec.zero ? 1 : 0)) return false;
      if (spec.maxA !== undefined && problem.a > spec.maxA) return false;
      return problem.dots === (spec.dots === true);
    }
    case 'grid': {
      if (problem.kind !== 'multiply' || problem.show !== 'boxes') return false;
      const a = digitsOf(problem.a);
      const b = digitsOf(problem.b);
      return a.length === spec.aDigits && b.length === 2 && ![...a, ...b].includes(0) && problem.b <= 29;
    }
    case 'missing': {
      if (problem.kind !== 'puzzle' || problem.shape.tiles !== null) return false;
      if (digitsOf(problem.a).length !== spec.aDigits || !spec.multipliers.includes(problem.b)) return false;
      const blanks = problem.shape.cells.filter((cell) => cell.given === null);
      if (blanks.length < 1 || blanks.length > spec.blanks) return false;
      return blanks.every((cell) => spec.where.includes(cell.group) || cell.group === 'a');
    }
    case 'tiles': {
      if (problem.kind !== 'puzzle' || problem.shape.tiles === null) return false;
      if (digitsOf(problem.a).length !== spec.aDigits || !spec.multipliers.includes(problem.b)) return false;
      const all = [...digitsOf(problem.a), ...digitsOf(problem.b), ...digitsOf(problem.a * problem.b)];
      return new Set(all).size === all.length && problem.shape.tiles.length === blankIndexes(problem.shape).length;
    }
    case 'mix':
      return false;
  }
}

/**
 * An independent count of a puzzle's answers: walk every a × b of the right
 * sizes and see which fit the shown digits (and the tiles). Shares no code
 * with solvePuzzle.
 */
function countAnswers(shape: PuzzleShape): number {
  const size = { a: 0, b: 0, p: 0 };
  for (const cell of shape.cells) size[cell.group]++;
  const tiles = shape.tiles ? shape.tiles.slice().sort().join('') : null;
  let count = 0;
  const low = (n: number) => (n === 1 ? 0 : 10 ** (n - 1));
  for (let a = low(size.a); a < 10 ** size.a; a++) {
    for (let b = low(size.b); b < 10 ** size.b; b++) {
      const text = `${a}${b}${a * b}`;
      if (text.length !== shape.cells.length || String(a * b).length !== size.p) continue;
      let fits = true;
      const hidden: string[] = [];
      for (let i = 0; i < text.length && fits; i++) {
        const given = shape.cells[i]!.given;
        if (given === null) hidden.push(text[i]!);
        else if (String(given) !== text[i]) fits = false;
      }
      if (fits && (tiles === null || hidden.sort().join('') === tiles)) count++;
    }
  }
  return count;
}

describe('tiers', () => {
  it('draws from the lower half, everything, or the upper half', () => {
    expect(tierSlice([5, 2, 4, 3], 0)).toEqual([2, 3]);
    expect(tierSlice([5, 2, 4, 3], 1)).toEqual([2, 3, 4, 5]);
    expect(tierSlice([5, 2, 4, 3], 2)).toEqual([4, 5]);
    expect(tierSlice([2, 3, 4], 0)).toEqual([2, 3]);
    expect(tierSlice([7], 2)).toEqual([7]);
  });
});

describe('generated questions stay inside their stage (A1)', () => {
  for (const stage of STAGES) {
    it(`${stage.id}`, () => {
      const specs = leaves(stage.spec);
      for (const tier of TIERS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
          const problem = generate(stage.spec, tier, mulberry32(seed * 31 + tier));
          expect(specs.some((spec) => obeys(spec, problem)), `${stage.id} tier ${tier} seed ${seed}: ${problem.key}`).toBe(true);
        }
      }
    });
  }

  it('normal and stretch questions with free digits really carry', () => {
    const spec = stageById('big-boxes')!.spec;
    for (const tier of [1, 2] as Tier[]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const problem = generate(spec, tier, mulberry32(seed));
        if (problem.kind === 'multiply') expect(needsCarry(problem.a, problem.b)).toBe(true);
      }
    }
  });

  it('the same seed gives the same question', () => {
    for (const stage of STAGES) {
      expect(generate(stage.spec, 1, mulberry32(77))).toEqual(generate(stage.spec, 1, mulberry32(77)));
    }
  });

  it('avoids questions already asked', () => {
    const spec = stageById('tiny-times')!.spec;
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const problem = generate(spec, 1, mulberry32(i + 1), { avoid: seen });
      expect(seen.has(problem.key)).toBe(false);
      seen.add(problem.key);
    }
  });

  it('asks missed facts more often', () => {
    const spec: Spec = { type: 'fact', tables: [6, 7, 8, 9] };
    let plain = 0;
    let weighted = 0;
    for (let seed = 1; seed <= 2000; seed++) {
      const first = generate(spec, 1, mulberry32(seed));
      const second = generate(spec, 1, mulberry32(seed), { factMisses: { '7x8': 4 } });
      if (first.kind === 'multiply' && factKey(first.a, first.b) === '7x8') plain++;
      if (second.kind === 'multiply' && factKey(second.a, second.b) === '7x8') weighted++;
    }
    expect(weighted).toBeGreaterThan(plain * 3);
  });
});

describe('every puzzle has exactly one answer (A2)', () => {
  const puzzleSpecs: [string, Spec][] = [
    ['lost-digit', stageById('lost-digit')!.spec],
    ['lost-digit-2', stageById('lost-digit-2')!.spec],
    ['lost-multiplier', stageById('lost-multiplier')!.spec],
    ['two-lost-digits', stageById('two-lost-digits')!.spec],
    ['tile-puzzle', stageById('tile-puzzle')!.spec],
    ['tiles with three digits', { type: 'tiles', aDigits: 3, multipliers: [2, 3, 4, 5, 6, 7, 8, 9] }],
    ['two blanks anywhere', { type: 'missing', aDigits: 3, multipliers: [2, 3, 4, 5, 6, 7, 8, 9], blanks: 2, where: ['a', 'b', 'p'] }],
  ];
  for (const [name, spec] of puzzleSpecs) {
    it(`${name}: 2,000 puzzles`, { timeout: 120_000 }, () => {
      let twoBlanks = 0;
      for (let seed = 1; seed <= 2000; seed++) {
        const problem = generate(spec, (seed % 3) as Tier, mulberry32(seed));
        if (problem.kind !== 'puzzle') throw new Error(`${name}: not a puzzle`);
        expect(countAnswers(problem.shape), `${problem.key}`).toBe(1);
        // The stored answer is that one answer, and the checker agrees.
        expect(checkPuzzle(problem.shape, problem.solution)).toBe(true);
        if (problem.solution.length >= 2) twoBlanks++;
        // A3: changing any one digit of the answer is refused.
        problem.solution.forEach((digit, i) => {
          const wrong = problem.solution.slice();
          wrong[i] = (digit + 1 + (seed % 8)) % 10;
          if (wrong[i] !== digit) expect(checkPuzzle(problem.shape, wrong)).toBe(false);
        });
      }
      // The two-blank and tile stages really do hide more than one digit most of the time.
      if (name !== 'lost-digit' && name !== 'lost-digit-2' && name !== 'lost-multiplier') {
        expect(twoBlanks).toBeGreaterThan(1500);
      }
    });
  }

  it('the plan\'s example 2_4 × 3 = 702 has the one answer 3', () => {
    const shape: PuzzleShape = {
      cells: [
        { group: 'a', given: 2 }, { group: 'a', given: null }, { group: 'a', given: 4 },
        { group: 'b', given: 3 },
        { group: 'p', given: 7 }, { group: 'p', given: 0 }, { group: 'p', given: 2 },
      ],
      tiles: null,
    };
    expect(countAnswers(shape)).toBe(1);
    expect(checkPuzzle(shape, [3])).toBe(true);
  });

  it('there are plenty of all-different multiplications for tiles', () => {
    expect(distinctDigitFacts(2, [2, 3, 4, 5, 6, 7, 8, 9]).length).toBeGreaterThan(40);
    expect(distinctDigitFacts(2, [4])).toContainEqual([17, 4]);
  });
});

describe('answers are checked right (A3)', () => {
  it('the true answer is accepted and near misses are refused, for every stage', () => {
    for (const stage of STAGES) {
      for (let seed = 1; seed <= 100; seed++) {
        const problem = generate(stage.spec, (seed % 3) as Tier, mulberry32(seed));
        if (problem.kind === 'puzzle') continue;
        expect(checkAnswer(problem, problem.answer)).toBe(true);
        const near = [problem.answer + 1, problem.answer - 1, problem.answer + 10, problem.answer * 10, problem.answer + 100];
        for (const wrong of near) expect(checkAnswer(problem, wrong)).toBe(false);
        if (problem.kind === 'multiply') expect(problem.answer).toBe(problem.a * problem.b);
      }
    }
  });
});
