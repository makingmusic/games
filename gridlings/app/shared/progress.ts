/**
 * What the game remembers between visits, and what a finished round earns.
 * The save holds nothing personal: no name, no email. It lives in the
 * browser's localStorage (src/storage.ts); this file only shapes and checks it.
 */
import { BONUS_CREATURES, CREATURES, STARTERS, isStarter } from './creatures';
import { PRACTICE_ID, STAGES, stageById, type Stage } from './curriculum';
import type { Spec, Tier } from './generate';
import { summarize, type Round, type RoundSummary } from './round';

export const SAVE_KEY = 'gridlings:save:v1';
export const BROKEN_KEY = 'gridlings:save:broken';
/** How much the newest question counts in a skill's moving first-try rate. */
export const SKILL_WEIGHT = 0.25;
const MAX_SPARKS = 9_999_999;

export type Stars = 0 | 1 | 2 | 3;

export interface StageRecord {
  stars: Stars;
  plays: number;
}

export interface SkillRecord {
  asked: number;
  clean: number;
  /** Moving average of first-try success, 0 to 1. */
  rate: number;
}

export interface Save {
  v: 1;
  stages: Record<string, StageRecord>;
  sparks: number;
  skills: Record<string, SkillRecord>;
  /** Misses per times-table fact ("6x7"); goes down again with clean answers. */
  facts: Record<string, number>;
  /** Stage ids whose lesson card has been seen. */
  lessons: string[];
  /** Grown-ups: every stage open, for looking around. */
  openAll: boolean;
  /** The child's own Gridling (a starter id), or null until they have chosen an egg. */
  pet: string | null;
  startedAt: number;
}

export function emptySave(now: number): Save {
  return { v: 1, stages: {}, sparks: 0, skills: {}, facts: {}, lessons: [], openAll: false, pet: null, startedAt: now };
}

/**
 * How the child's own Gridling grows: sparks are its brain food. Each level
 * has a name a child can be proud of; some bring something to wear.
 */
export const PET_LEVELS: readonly { at: number; title: string; gift: string | null }[] = [
  { at: 0, title: 'Hatchling', gift: null },
  { at: 20, title: 'Little thinker', gift: null },
  { at: 60, title: 'Quick counter', gift: 'clever glasses' },
  { at: 120, title: 'Box builder', gift: null },
  { at: 200, title: 'Number whiz', gift: 'a thinking cap' },
  { at: 320, title: 'Puzzle cracker', gift: null },
  { at: 480, title: 'Times master', gift: 'a gold medal' },
  { at: 700, title: 'Brain box', gift: null },
  { at: 1000, title: 'Super genius', gift: 'a crown' },
  { at: 1400, title: 'Grand Gridling', gift: 'sparkles' },
];

export interface PetLevel {
  /** 1 to PET_LEVELS.length. */
  level: number;
  title: string;
  /** What arrived with this level, if anything. */
  gift: string | null;
  /** Sparks at which this level began. */
  from: number;
  /** Sparks at which the next level begins; null at the top. */
  next: number | null;
  /** How far through this level, 0 to 1 (1 at the top level). */
  progress: number;
}

export function petLevel(sparks: number): PetLevel {
  let index = 0;
  for (let i = 0; i < PET_LEVELS.length; i++) if (sparks >= PET_LEVELS[i]!.at) index = i;
  const here = PET_LEVELS[index]!;
  const next = PET_LEVELS[index + 1]?.at ?? null;
  return {
    level: index + 1,
    title: here.title,
    gift: here.gift,
    from: here.at,
    next,
    progress: next === null ? 1 : Math.min(1, Math.max(0, (sparks - here.at) / (next - here.at))),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function wholeNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

/**
 * Read a stored save. Anything unreadable gives a fresh save with
 * `broken: true` (the caller keeps the old text aside); a readable save has
 * each field checked on its own, so one bad value never loses the rest.
 */
export function parseSave(raw: string | null, now: number): { save: Save; broken: boolean } {
  if (raw === null) return { save: emptySave(now), broken: false };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { save: emptySave(now), broken: true };
  }
  if (!isRecord(data) || data.v !== 1) return { save: emptySave(now), broken: true };
  const save = emptySave(wholeNumber(data.startedAt, 0, Number.MAX_SAFE_INTEGER, now));
  if (isRecord(data.stages)) {
    for (const stage of STAGES) {
      const record = data.stages[stage.id];
      if (!isRecord(record)) continue;
      save.stages[stage.id] = {
        stars: wholeNumber(record.stars, 0, 3, 0) as Stars,
        plays: wholeNumber(record.plays, 0, 1_000_000, 0),
      };
    }
  }
  save.sparks = wholeNumber(data.sparks, 0, MAX_SPARKS, 0);
  if (isRecord(data.skills)) {
    for (const stage of STAGES) {
      const record = data.skills[stage.id];
      if (!isRecord(record)) continue;
      const asked = wholeNumber(record.asked, 0, 10_000_000, 0);
      const rate = typeof record.rate === 'number' && Number.isFinite(record.rate) ? Math.min(1, Math.max(0, record.rate)) : 0;
      save.skills[stage.id] = { asked, clean: wholeNumber(record.clean, 0, asked, 0), rate };
    }
  }
  if (isRecord(data.facts)) {
    for (const [key, value] of Object.entries(data.facts)) {
      if (!/^\d{1,2}x\d{1,2}$/.test(key)) continue;
      const misses = wholeNumber(value, 0, 99, 0);
      if (misses > 0) save.facts[key] = misses;
    }
  }
  if (Array.isArray(data.lessons)) {
    save.lessons = STAGES.map((stage) => stage.id).filter((id) => (data.lessons as unknown[]).includes(id));
  }
  save.openAll = data.openAll === true;
  // Saves from before the child's own Gridling have no pet: they choose an egg on the next visit.
  save.pet = isStarter(data.pet) ? data.pet : null;
  return { save, broken: false };
}

export function serializeSave(save: Save): string {
  return JSON.stringify(save);
}

export function starsOf(save: Save, stageId: string): Stars {
  return save.stages[stageId]?.stars ?? 0;
}

/** A stage is open when it is the first, when the one before it has a star, or when a grown-up opened all. */
export function isOpen(save: Save, stageId: string): boolean {
  const at = STAGES.findIndex((stage) => stage.id === stageId);
  if (at < 0) return false;
  if (at === 0 || save.openAll) return true;
  return starsOf(save, STAGES[at - 1]!.id) > 0;
}

/** The first open stage with no star yet: where the buddy stands. Null when every stage has one. */
export function nextStage(save: Save): Stage | null {
  return STAGES.find((stage) => starsOf(save, stage.id) === 0 && isOpen(save, stage.id)) ?? null;
}

export function totalStars(save: Save): number {
  return STAGES.reduce((sum, stage) => sum + starsOf(save, stage.id), 0);
}

/**
 * How grown a Gridling is: 0 not hatched, 1 baby, 2 grown, 3 crowned. A stage
 * Gridling follows its stage's stars; a bonus one arrives grown.
 */
export function growthOf(save: Save, creatureId: string): Stars {
  const bonus = BONUS_CREATURES.find((creature) => creature.id === creatureId);
  if (bonus) return save.sparks >= (bonus.bonusAt ?? Infinity) ? 2 : 0;
  const stage = STAGES.find((candidate) => candidate.creature === creatureId);
  return stage ? starsOf(save, stage.id) : 0;
}

export function hatchedCount(save: Save): number {
  return CREATURES.filter((creature) => growthOf(save, creature.id) > 0).length;
}

/** The buddy: the child's own Gridling (the first starter until they have chosen). */
export function buddyOf(save: Save): string {
  return save.pet ?? STARTERS[0]!.id;
}

/** Where a round should start: gentler for a shaky skill, a stretch for a secure one. */
export function startTier(save: Save, skill: string): Tier {
  const record = save.skills[skill];
  if (!record || record.asked < 4) return 1;
  if (record.rate < 0.5) return 0;
  if (record.rate > 0.9) return 2;
  return 1;
}

/**
 * Feeding time: a mix of the stages played so far, with the skills that go
 * wrong most often appearing up to three times as often.
 */
export function practiceSpec(save: Save): Spec {
  const played = STAGES.filter((stage) => starsOf(save, stage.id) > 0 && stage.spec.type !== 'mix');
  const pool = played.length > 0 ? played : [STAGES[0]!];
  const parts: Spec[] = [];
  const skills: string[] = [];
  for (const stage of pool) {
    const rate = save.skills[stage.id]?.rate ?? 0.6;
    const copies = rate < 0.5 ? 3 : rate < 0.8 ? 2 : 1;
    for (let i = 0; i < copies; i++) {
      parts.push(stage.spec);
      skills.push(stage.id);
    }
  }
  return { type: 'mix', parts, skills };
}

export interface Reward {
  summary: RoundSummary;
  /** Stars on this stage before the round (0 for Feeding time). */
  starsBefore: Stars;
  /** The best stars on this stage now. */
  starsNow: Stars;
  /** The stage's Gridling, when this round hatched it. */
  hatched: string | null;
  /** The stage's Gridling, when this round made it grow. */
  grew: string | null;
  /** Bonus Gridlings the new spark total brought. */
  bonus: string[];
  /** The stage this round opened, if any. */
  opened: string | null;
  sparksBefore: number;
  sparksNow: number;
  /** The child's Gridling reached a new level in this round. */
  leveledUp: boolean;
}

/** Add a finished round to the save. Stars never go down; sparks are never taken away. */
export function applyRound(save: Save, round: Round): { save: Save; reward: Reward } {
  const summary = summarize(round);
  const stage = round.stageId === PRACTICE_ID ? undefined : stageById(round.stageId);
  const next: Save = {
    ...save,
    stages: { ...save.stages },
    skills: { ...save.skills },
    facts: { ...save.facts },
    sparks: Math.min(MAX_SPARKS, save.sparks + summary.sparks),
  };

  for (const result of round.results) {
    if (stageById(result.skill)) {
      const old = next.skills[result.skill] ?? { asked: 0, clean: 0, rate: result.clean ? 1 : 0 };
      const hit = result.clean ? 1 : 0;
      next.skills[result.skill] = {
        asked: old.asked + 1,
        clean: old.clean + hit,
        rate: old.asked === 0 ? hit : old.rate * (1 - SKILL_WEIGHT) + hit * SKILL_WEIGHT,
      };
    }
    if (result.fact) {
      const misses = (next.facts[result.fact] ?? 0) + (result.clean ? -1 : 1);
      if (misses > 0) next.facts[result.fact] = Math.min(99, misses);
      else delete next.facts[result.fact];
    }
  }

  const starsBefore = stage ? starsOf(save, stage.id) : 0;
  let starsNow: Stars = starsBefore;
  let opened: string | null = null;
  if (stage) {
    starsNow = Math.max(starsBefore, summary.stars) as Stars;
    next.stages[stage.id] = { stars: starsNow, plays: (save.stages[stage.id]?.plays ?? 0) + 1 };
    const after = STAGES[STAGES.indexOf(stage) + 1];
    if (after && starsBefore === 0 && !isOpen(save, after.id)) opened = after.id;
  }

  const bonus = BONUS_CREATURES.filter(
    (creature) => save.sparks < (creature.bonusAt ?? Infinity) && next.sparks >= (creature.bonusAt ?? Infinity),
  ).map((creature) => creature.id);

  return {
    save: next,
    reward: {
      summary,
      starsBefore,
      starsNow,
      hatched: stage && starsBefore === 0 ? stage.creature : null,
      grew: stage && starsBefore > 0 && starsNow > starsBefore ? stage.creature : null,
      bonus,
      opened,
      sparksBefore: save.sparks,
      sparksNow: next.sparks,
      leveledUp: petLevel(next.sparks).level > petLevel(save.sparks).level,
    },
  };
}
