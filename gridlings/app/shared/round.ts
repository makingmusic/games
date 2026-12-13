/**
 * One round of a stage: which question comes next, how hard, and what the
 * child earned. Pure functions over a plain object, so a round can be tested
 * (and one day resumed) without a screen.
 */
import { allowance } from './check';
import { factKey, generate, type Problem, type Spec, type Tier } from './generate';
import { mixSeed, mulberry32 } from './rng';

/** At most this many second-chance questions are added to a round. */
export const MAX_SECOND_CHANCES = 2;
export const SPARKS_CLEAN = 3;
export const SPARKS_OTHER = 1;
/** From this many clean answers in a row, each is worth one more spark. */
export const STREAK_BONUS_FROM = 3;

export interface QuestionResult {
  key: string;
  /** The skill it trained: the mix's named skill, else the round's stage. */
  skill: string;
  /** The times-table fact, for fact questions only. */
  fact: string | null;
  mistakes: number;
  /** An answer was filled in for the child. */
  helped: boolean;
  /** Right first time (a boxes question allows one slip) and not helped. */
  clean: boolean;
  /** A second-chance question (not counted for stars). */
  second: boolean;
  sparks: number;
}

export interface Round {
  stageId: string;
  spec: Spec;
  seed: number;
  /** Questions generated so far (each has its own seed). */
  draws: number;
  /** Questions planned at the start. */
  base: number;
  /** Second-chance questions added so far. */
  extra: number;
  tier: Tier;
  /** Clean answers in a row. */
  streak: number;
  /** The question on screen; null when the round is over. */
  current: Problem | null;
  currentSecond: boolean;
  results: QuestionResult[];
  factMisses: Readonly<Record<string, number>>;
}

export interface RoundStart {
  stageId: string;
  spec: Spec;
  seed: number;
  questions: number;
  tier: Tier;
  factMisses?: Readonly<Record<string, number>>;
}

function draw(round: Round, tier: Tier): { problem: Problem; draws: number } {
  const rng = mulberry32(mixSeed(round.seed, round.draws));
  const avoid = new Set(round.results.map((result) => result.key));
  if (round.current) avoid.add(round.current.key);
  const problem = generate(round.spec, tier, rng, { avoid, factMisses: round.factMisses });
  return { problem, draws: round.draws + 1 };
}

export function startRound(start: RoundStart): Round {
  const round: Round = {
    stageId: start.stageId,
    spec: start.spec,
    seed: start.seed >>> 0,
    draws: 0,
    base: Math.max(1, Math.floor(start.questions)),
    extra: 0,
    tier: start.tier,
    streak: 0,
    current: null,
    currentSecond: false,
    results: [],
    factMisses: start.factMisses ?? {},
  };
  const first = draw(round, round.tier);
  return { ...round, current: first.problem, draws: first.draws };
}

export function roundTotal(round: Round): number {
  return round.base + round.extra;
}

export function roundOver(round: Round): boolean {
  return round.current === null;
}

/** The fact a question drills, if it is a times-table fact. */
function factOf(problem: Problem): string | null {
  return problem.kind === 'multiply' && problem.help === 'dots' ? factKey(problem.a, problem.b) : null;
}

/**
 * Record how the current question went and move on. `mistakes` is the number
 * of wrong tries; `helped` is true when an answer was filled in for the child.
 */
export function finishQuestion(round: Round, outcome: { mistakes: number; helped: boolean }): Round {
  const problem = round.current;
  if (!problem) return round;
  const mistakes = Math.max(0, Math.floor(outcome.mistakes));
  const clean = !outcome.helped && mistakes <= allowance(problem);
  const streak = clean ? round.streak + 1 : 0;
  const sparks = clean ? SPARKS_CLEAN + (streak >= STREAK_BONUS_FROM ? 1 : 0) : SPARKS_OTHER;
  const result: QuestionResult = {
    key: problem.key,
    skill: problem.skill ?? round.stageId,
    fact: factOf(problem),
    mistakes,
    helped: outcome.helped,
    clean,
    second: round.currentSecond,
    sparks,
  };
  let tier = round.tier;
  let extra = round.extra;
  if (clean) {
    if (streak % 2 === 0 && tier < 2) tier = (tier + 1) as Tier;
  } else {
    if (tier > 0) tier = (tier - 1) as Tier;
    // A missed question earns one gentler question at the end of the round.
    if (!round.currentSecond && extra < MAX_SECOND_CHANCES) extra += 1;
  }
  const next: Round = { ...round, tier, extra, streak, results: [...round.results, result] };
  const asked = next.results.length;
  if (asked >= next.base + next.extra) return { ...next, current: null, currentSecond: false };
  const second = asked >= next.base;
  const drawn = draw(next, second ? 0 : tier);
  return { ...next, current: drawn.problem, currentSecond: second, draws: drawn.draws };
}

export interface RoundSummary {
  stars: 1 | 2 | 3;
  /** Clean answers among the planned questions. */
  clean: number;
  /** Planned questions. */
  base: number;
  /** Every question asked, second chances included. */
  asked: number;
  sparks: number;
}

/** Stars for a share of clean answers: 3 from 80%, 2 from 50%, else 1. */
export function starsFor(clean: number, base: number): 1 | 2 | 3 {
  const share = base > 0 ? clean / base : 0;
  if (share >= 0.8) return 3;
  if (share >= 0.5) return 2;
  return 1;
}

export function summarize(round: Round): RoundSummary {
  const planned = round.results.filter((result) => !result.second);
  const clean = planned.filter((result) => result.clean).length;
  return {
    stars: starsFor(clean, round.base),
    clean,
    base: round.base,
    asked: round.results.length,
    sparks: round.results.reduce((sum, result) => sum + result.sparks, 0),
  };
}
