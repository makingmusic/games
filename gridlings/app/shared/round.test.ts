import { describe, expect, it } from 'vitest';
import { ROUND_QUESTIONS, STAGES, stageById } from './curriculum';
import { finishQuestion, MAX_SECOND_CHANCES, roundOver, roundTotal, starsFor, startRound, summarize, type Round } from './round';

function play(stageId: string, seed: number, outcome: (index: number) => { mistakes: number; helped: boolean }): Round {
  const stage = stageById(stageId)!;
  let round = startRound({ stageId, spec: stage.spec, seed, questions: ROUND_QUESTIONS, tier: 1 });
  let index = 0;
  while (!roundOver(round)) {
    round = finishQuestion(round, outcome(index++));
    if (index > 50) throw new Error('round did not end');
  }
  return round;
}

const clean = () => ({ mistakes: 0, helped: false });
const missed = () => ({ mistakes: 3, helped: true });

describe('a round always ends and never fails (A6)', () => {
  for (const stage of STAGES) {
    it(`${stage.id}: all right, all wrong and mixed`, () => {
      const perfect = play(stage.id, 11, clean);
      expect(perfect.results).toHaveLength(ROUND_QUESTIONS);
      expect(summarize(perfect).stars).toBe(3);

      const rough = play(stage.id, 12, missed);
      expect(rough.results).toHaveLength(ROUND_QUESTIONS + MAX_SECOND_CHANCES);
      expect(summarize(rough).stars).toBe(1);

      const mixed = play(stage.id, 13, (i) => (i % 2 === 0 ? clean() : missed()));
      expect(mixed.results.length).toBeGreaterThanOrEqual(ROUND_QUESTIONS);
      expect(mixed.results.length).toBeLessThanOrEqual(ROUND_QUESTIONS + MAX_SECOND_CHANCES);
      expect(summarize(mixed).stars).toBe(2);
    });
  }
});

describe('round rules', () => {
  it('gives stars by the share of clean answers', () => {
    expect(starsFor(6, 6)).toBe(3);
    expect(starsFor(5, 6)).toBe(3);
    expect(starsFor(4, 6)).toBe(2);
    expect(starsFor(3, 6)).toBe(2);
    expect(starsFor(2, 6)).toBe(1);
    expect(starsFor(0, 6)).toBe(1);
  });

  it('pays sparks: 3 clean, 1 otherwise, one more from the third clean in a row', () => {
    const perfect = play('tiny-times', 5, clean);
    expect(perfect.results.map((result) => result.sparks)).toEqual([3, 3, 4, 4, 4, 4]);
    const rough = play('tiny-times', 5, missed);
    expect(summarize(rough).sparks).toBe(ROUND_QUESTIONS + MAX_SECOND_CHANCES);
  });

  it('raises the tier after two clean answers in a row and lowers it after a miss', () => {
    const stage = stageById('big-boxes')!;
    let round = startRound({ stageId: stage.id, spec: stage.spec, seed: 3, questions: 6, tier: 1 });
    round = finishQuestion(round, clean());
    expect(round.tier).toBe(1);
    round = finishQuestion(round, clean());
    expect(round.tier).toBe(2);
    round = finishQuestion(round, missed());
    expect(round.tier).toBe(1);
    round = finishQuestion(round, missed());
    expect(round.tier).toBe(0);
    round = finishQuestion(round, missed());
    expect(round.tier).toBe(0);
  });

  it('adds a second chance for a miss, at the end, and none for missing a second chance', () => {
    const stage = stageById('tiny-times')!;
    let round = startRound({ stageId: stage.id, spec: stage.spec, seed: 9, questions: 6, tier: 1 });
    round = finishQuestion(round, missed());
    expect(roundTotal(round)).toBe(7);
    for (let i = 0; i < 5; i++) {
      expect(round.currentSecond).toBe(false);
      round = finishQuestion(round, clean());
    }
    expect(round.currentSecond).toBe(true);
    round = finishQuestion(round, missed());
    expect(roundOver(round)).toBe(true);
    expect(round.results).toHaveLength(7);
    expect(round.results[6]!.second).toBe(true);
    // Stars count the six planned questions only: 5 of 6 clean.
    expect(summarize(round).stars).toBe(3);
  });

  it('allows one slip in a boxes question and none in a plain one', () => {
    const boxes = play('three-boxes', 4, () => ({ mistakes: 1, helped: false }));
    expect(boxes.results.every((result) => result.clean)).toBe(true);
    const plain = play('on-your-own', 4, () => ({ mistakes: 1, helped: false }));
    expect(plain.results.some((result) => result.clean)).toBe(false);
    const helped = play('three-boxes', 4, () => ({ mistakes: 0, helped: true }));
    expect(helped.results.some((result) => result.clean)).toBe(false);
  });

  it('does not repeat a question within a round', () => {
    for (const stage of STAGES) {
      const round = play(stage.id, 21, (i) => (i % 3 === 0 ? missed() : clean()));
      const keys = round.results.map((result) => result.key);
      expect(new Set(keys).size, stage.id).toBe(keys.length);
    }
  });

  it('is the same round for the same seed', () => {
    expect(play('grand-mix', 42, clean).results).toEqual(play('grand-mix', 42, clean).results);
    expect(play('grand-mix', 42, clean).results).not.toEqual(play('grand-mix', 43, clean).results);
  });

  it('remembers which fact a fact question drilled', () => {
    const round = play('tiny-times', 8, clean);
    expect(round.results.every((result) => /^\d+x\d+$/.test(result.fact ?? ''))).toBe(true);
    expect(play('big-boxes', 8, clean).results.every((result) => result.fact === null)).toBe(true);
  });

  it('ignores a finish after the round is over', () => {
    const round = play('tiny-times', 8, clean);
    expect(finishQuestion(round, clean())).toBe(round);
  });
});
