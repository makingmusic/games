import { describe, expect, it } from 'vitest';
import { BONUS_CREATURES, CREATURES, STARTERS, creatureById } from './creatures';
import { LANDS, PRACTICE_ID, PRACTICE_QUESTIONS, ROUND_QUESTIONS, STAGES, stageById } from './curriculum';
import {
  applyRound, buddyOf, emptySave, growthOf, hatchedCount, isOpen, nextStage, parseSave, PET_LEVELS, petLevel,
  practiceSpec, serializeSave, startTier, starsOf, totalStars, type Save,
} from './progress';
import { finishQuestion, roundOver, startRound, type Round } from './round';

function play(stageId: string, save: Save, cleanAt: (index: number) => boolean, seed = 7): Round {
  const stage = stageById(stageId);
  let round = startRound({
    stageId,
    spec: stage ? stage.spec : practiceSpec(save),
    seed,
    questions: stage ? ROUND_QUESTIONS : PRACTICE_QUESTIONS,
    tier: 1,
  });
  let index = 0;
  while (!roundOver(round)) {
    round = finishQuestion(round, cleanAt(index++) ? { mistakes: 0, helped: false } : { mistakes: 2, helped: false });
  }
  return round;
}

describe('the curriculum', () => {
  it('has 22 stages in 5 lands, each with its own Gridling and a lesson', () => {
    expect(STAGES).toHaveLength(22);
    expect(LANDS).toHaveLength(5);
    expect(new Set(STAGES.map((stage) => stage.id)).size).toBe(22);
    expect(new Set(STAGES.map((stage) => stage.creature)).size).toBe(22);
    for (const stage of STAGES) {
      expect(LANDS.some((land) => land.id === stage.land)).toBe(true);
      expect(creatureById(stage.creature)).toBeDefined();
      expect(stage.lesson.length).toBeGreaterThan(0);
    }
  });

  it('has 25 Gridlings with different names, 3 of them bonus', () => {
    expect(CREATURES).toHaveLength(25);
    expect(new Set(CREATURES.map((creature) => creature.name)).size).toBe(25);
    expect(BONUS_CREATURES.map((creature) => creature.bonusAt)).toEqual([150, 400, 800]);
  });

  it('keeps lands together and in order', () => {
    const order = STAGES.map((stage) => stage.land).filter((land, i, all) => land !== all[i - 1]);
    expect(order).toEqual(LANDS.map((land) => land.id));
  });
});

describe('saving (A7)', () => {
  it('starts with only the first stage open', () => {
    const save = emptySave(1);
    expect(isOpen(save, 'tiny-times')).toBe(true);
    expect(isOpen(save, 'tens-trick')).toBe(false);
    expect(isOpen(save, 'no-such-stage')).toBe(false);
    expect(nextStage(save)?.id).toBe('tiny-times');
    expect(save.pet).toBeNull();
    expect(buddyOf(save)).toBe('nibbo');
    expect(buddyOf({ ...save, pet: 'wobb' })).toBe('wobb');
    expect(hatchedCount(save)).toBe(0);
  });

  it('round-trips through text', () => {
    let save = emptySave(1000);
    save = applyRound(save, play('tiny-times', save, () => true)).save;
    save = applyRound(save, play('tens-trick', save, (i) => i % 2 === 0)).save;
    save = { ...save, lessons: ['tiny-times'], openAll: true, pet: 'fizzle' };
    expect(parseSave(serializeSave(save), 5)).toEqual({ save, broken: false });
  });

  it('gives a fresh game for a missing save and marks an unreadable one', () => {
    expect(parseSave(null, 9)).toEqual({ save: emptySave(9), broken: false });
    for (const raw of ['', 'not json', '[]', 'null', '42', '{"v":2}', '{"stages":{}}']) {
      expect(parseSave(raw, 9)).toEqual({ save: emptySave(9), broken: true });
    }
  });

  it('keeps what is good in a save with bad values', () => {
    const raw = JSON.stringify({
      v: 1,
      stages: { 'tiny-times': { stars: 7, plays: -4 }, 'tens-trick': { stars: 2, plays: 3 }, 'made-up': { stars: 3, plays: 1 }, 'break-it-up': 'x' },
      sparks: 'lots',
      skills: { 'tiny-times': { asked: 4, clean: 9, rate: 5 }, 'made-up': { asked: 1, clean: 1, rate: 1 } },
      facts: { '6x7': 3, 'bad key': 2, '2x2': -1, '7x8': 1000 },
      lessons: ['tens-trick', 'made-up', 5],
      openAll: 'yes',
      pet: 'dottle',
      startedAt: 'now',
    });
    const { save, broken } = parseSave(raw, 77);
    expect(broken).toBe(false);
    expect(save.stages).toEqual({ 'tiny-times': { stars: 3, plays: 0 }, 'tens-trick': { stars: 2, plays: 3 } });
    expect(save.sparks).toBe(0);
    expect(save.skills).toEqual({ 'tiny-times': { asked: 4, clean: 4, rate: 1 } });
    expect(save.facts).toEqual({ '6x7': 3, '7x8': 99 });
    expect(save.lessons).toEqual(['tens-trick']);
    expect(save.openAll).toBe(false);
    // Only a starter can be the child's own Gridling.
    expect(save.pet).toBeNull();
    expect(save.startedAt).toBe(77);
  });

  it('reads a save from before the child had a Gridling of their own', () => {
    const old = JSON.stringify({ v: 1, stages: { 'tiny-times': { stars: 3, plays: 1 } }, sparks: 22, skills: {}, facts: {}, lessons: [], openAll: false, startedAt: 5 });
    const { save, broken } = parseSave(old, 9);
    expect(broken).toBe(false);
    expect(save).toMatchObject({ pet: null, sparks: 22, stages: { 'tiny-times': { stars: 3, plays: 1 } } });
  });

  it('holds nothing personal', () => {
    const save = applyRound(emptySave(1), play('tiny-times', emptySave(1), () => true)).save;
    expect(Object.keys(save).sort()).toEqual(['facts', 'lessons', 'openAll', 'pet', 'skills', 'sparks', 'stages', 'startedAt', 'v']);
    expect(serializeSave(save)).not.toMatch(/name|email|@/i);
  });
});

describe('rewards', () => {
  it('a first finish hatches the Gridling, opens the next stage and moves the buddy', () => {
    const save = emptySave(1);
    const { save: after, reward } = applyRound(save, play('tiny-times', save, () => false));
    expect(reward.summary.stars).toBe(1);
    expect(reward).toMatchObject({ starsBefore: 0, starsNow: 1, hatched: 'dottle', grew: null, opened: 'tens-trick' });
    expect(growthOf(after, 'dottle')).toBe(1);
    expect(isOpen(after, 'tens-trick')).toBe(true);
    expect(nextStage(after)?.id).toBe('tens-trick');
    expect(after.stages['tiny-times']).toEqual({ stars: 1, plays: 1 });
    expect(totalStars(after)).toBe(1);
  });

  it('a better replay grows the Gridling; a worse one never takes stars away', () => {
    let save = emptySave(1);
    save = applyRound(save, play('tiny-times', save, () => false)).save;
    const better = applyRound(save, play('tiny-times', save, () => true));
    expect(better.reward).toMatchObject({ starsBefore: 1, starsNow: 3, hatched: null, grew: 'dottle', opened: null });
    const worse = applyRound(better.save, play('tiny-times', better.save, () => false));
    expect(worse.reward).toMatchObject({ starsBefore: 3, starsNow: 3, hatched: null, grew: null });
    expect(starsOf(worse.save, 'tiny-times')).toBe(3);
    expect(worse.save.stages['tiny-times']!.plays).toBe(3);
    expect(worse.save.sparks).toBeGreaterThan(better.save.sparks);
  });

  it('brings a bonus Gridling when sparks cross its mark', () => {
    const save = { ...emptySave(1), sparks: 140 };
    const { save: after, reward } = applyRound(save, play('tiny-times', save, () => true));
    expect(after.sparks).toBe(140 + 22);
    expect(reward.bonus).toEqual(['glim']);
    expect(growthOf(after, 'glim')).toBe(2);
    expect(growthOf(after, 'embre')).toBe(0);
    expect(applyRound(after, play('tiny-times', after, () => true)).reward.bonus).toEqual([]);
  });

  it('remembers skills and facts', () => {
    let save = emptySave(1);
    save = applyRound(save, play('tiny-times', save, () => false)).save;
    const skill = save.skills['tiny-times']!;
    expect(skill.asked).toBe(8);
    expect(skill.clean).toBe(0);
    expect(skill.rate).toBe(0);
    expect(Object.keys(save.facts).length).toBeGreaterThan(0);
    expect(startTier(save, 'tiny-times')).toBe(0);
    expect(startTier(save, 'tens-trick')).toBe(1);
    for (let i = 0; i < 4; i++) save = applyRound(save, play('tiny-times', save, () => true, 100 + i)).save;
    expect(save.skills['tiny-times']!.rate).toBeGreaterThan(0.9);
    expect(startTier(save, 'tiny-times')).toBe(2);
  });

  it('Feeding time pays sparks and trains the skills it asked, but gives no stars', () => {
    let save = emptySave(1);
    save = applyRound(save, play('tiny-times', save, () => true)).save;
    save = applyRound(save, play('tens-trick', save, () => false)).save;
    const spec = practiceSpec(save);
    expect(spec.type).toBe('mix');
    if (spec.type === 'mix') {
      // The shaky skill appears three times as often as the secure one.
      expect(spec.skills!.filter((skill) => skill === 'tens-trick')).toHaveLength(3);
      expect(spec.skills!.filter((skill) => skill === 'tiny-times')).toHaveLength(1);
    }
    const round = play(PRACTICE_ID, save, () => true);
    expect(round.results).toHaveLength(PRACTICE_QUESTIONS);
    expect(round.results.every((result) => result.skill === 'tiny-times' || result.skill === 'tens-trick')).toBe(true);
    const { save: after, reward } = applyRound(save, round);
    expect(reward).toMatchObject({ starsBefore: 0, starsNow: 0, hatched: null, grew: null, opened: null });
    expect(after.stages).toEqual(save.stages);
    expect(after.sparks).toBeGreaterThan(save.sparks);
    const asked = (s: Save) => (s.skills['tiny-times']?.asked ?? 0) + (s.skills['tens-trick']?.asked ?? 0);
    expect(asked(after)).toBe(asked(save) + PRACTICE_QUESTIONS);
  });

  it("grows the child's own Gridling with sparks", () => {
    expect(STARTERS).toHaveLength(3);
    expect(STARTERS.every((starter) => creatureById(starter.id) === starter && !CREATURES.includes(starter))).toBe(true);
    expect(petLevel(0)).toMatchObject({ level: 1, title: 'Hatchling', from: 0, next: 20, progress: 0 });
    expect(petLevel(10).progress).toBe(0.5);
    expect(petLevel(20)).toMatchObject({ level: 2, title: 'Little thinker' });
    expect(petLevel(60)).toMatchObject({ level: 3, gift: 'clever glasses' });
    expect(petLevel(99_999)).toMatchObject({ level: PET_LEVELS.length, next: null, progress: 1 });
    // Levels only ever go up with sparks.
    let last = 0;
    for (let sparks = 0; sparks <= 1500; sparks++) {
      const { level } = petLevel(sparks);
      expect(level).toBeGreaterThanOrEqual(last);
      last = level;
    }
    // A perfect first stage (22 sparks) is enough for the first level-up.
    const save = emptySave(1);
    const { reward } = applyRound(save, play('tiny-times', save, () => true));
    expect(reward).toMatchObject({ sparksBefore: 0, sparksNow: 22, leveledUp: true });
    const again = applyRound({ ...save, sparks: 22 }, play('tiny-times', save, () => true));
    expect(again.reward.leveledUp).toBe(false);
  });

  it('a grown-up can open every stage', () => {
    const save = { ...emptySave(1), openAll: true };
    expect(STAGES.every((stage) => isOpen(save, stage.id))).toBe(true);
    // Nothing played yet: Feeding time falls back to the first stage.
    const spec = practiceSpec(save);
    expect(spec.type === 'mix' && spec.skills!.every((skill) => skill === 'tiny-times')).toBe(true);
  });
});
