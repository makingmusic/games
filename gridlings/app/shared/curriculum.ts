/**
 * The trail: five lands, 22 stages. A stage's id is what a save remembers,
 * so ids never change once children have played; names and text may.
 */
import type { Spec } from './generate';

export interface Land {
  id: string;
  name: string;
  /** Colour wheel angle for the land's part of the trail. */
  hue: number;
}

export interface Stage {
  id: string;
  land: string;
  name: string;
  /** What the child is about to do, in a few words. */
  goal: string;
  spec: Spec;
  /** Shown the first time (and from the question screen's "?" button). Short sentences. */
  lesson: string[];
  /** A worked a × b drawn in boxes on the lesson card. */
  lessonExample?: [number, number];
  /** The Gridling whose egg waits on this stage. */
  creature: string;
}

/** Questions in a stage's round, before second chances. */
export const ROUND_QUESTIONS = 6;
/** Questions in a Feeding time round. */
export const PRACTICE_QUESTIONS = 8;
export const PRACTICE_ID = 'feeding-time';

export const LANDS: readonly Land[] = [
  { id: 'hill', name: 'Hatchling Hill', hue: 140 },
  { id: 'boxwood', name: 'Boxwood', hue: 45 },
  { id: 'peaks', name: 'Three-Peak', hue: 205 },
  { id: 'bay', name: 'Big Times Bay', hue: 330 },
  { id: 'puzzle', name: 'Puzzle Peaks', hue: 270 },
];

const SMALL = [2, 3, 4, 5];
const BIG = [6, 7, 8, 9];
const ALL = [2, 3, 4, 5, 6, 7, 8, 9];

export const STAGES: readonly Stage[] = [
  {
    id: 'tiny-times',
    land: 'hill',
    name: 'Tiny times',
    goal: 'Times tables for 2, 3, 4, 5 and 10',
    spec: { type: 'fact', tables: [2, 3, 4, 5, 10] },
    lesson: ['4 × 3 means 4 lots of 3.', 'Stuck? Tap the lamp to see the dots, and count them.'],
    creature: 'dottle',
  },
  {
    id: 'tens-trick',
    land: 'hill',
    name: 'Tens trick',
    goal: 'Multiply tens, like 30 × 4',
    spec: { type: 'tens', unit: 10, tables: SMALL },
    lesson: ['30 is 3 tens.', '3 tens × 4 = 12 tens.', '12 tens is 120. That is the tens trick!'],
    creature: 'tenno',
  },
  {
    id: 'hundreds-trick',
    land: 'hill',
    name: 'Hundreds trick',
    goal: 'Multiply hundreds, like 200 × 4',
    spec: { type: 'tens', unit: 100, tables: SMALL },
    lesson: ['200 is 2 hundreds.', '2 hundreds × 4 = 8 hundreds.', '8 hundreds is 800.'],
    creature: 'hundo',
  },
  {
    id: 'break-it-up',
    land: 'hill',
    name: 'Break it up',
    goal: 'Split a number into hundreds, tens and ones',
    spec: { type: 'mix', parts: [{ type: 'split', digits: 2 }, { type: 'split', digits: 3 }, { type: 'split', digits: 3 }] },
    lesson: ['Every number can be broken into parts.', '246 = 200 + 40 + 6.', 'The 2 means 200, the 4 means 40 and the 6 means 6.'],
    creature: 'splitch',
  },
  {
    id: 'two-boxes',
    land: 'boxwood',
    name: 'Two boxes',
    goal: 'Use two boxes, like 23 × 3',
    spec: { type: 'multiply', aDigits: 2, multipliers: [2, 3, 4], carry: 'none', show: 'boxes', dots: true, maxA: 29 },
    lesson: ['23 × 3 is a lot of dots to count.', 'Break 23 into 20 and 3. Now there are two easy boxes.', '20 × 3 = 60 and 3 × 3 = 9. Add them: 69!'],
    lessonExample: [23, 3],
    creature: 'boxby',
  },
  {
    id: 'bigger-boxes',
    land: 'boxwood',
    name: 'Bigger boxes',
    goal: 'Two boxes with bigger numbers',
    spec: { type: 'multiply', aDigits: 2, multipliers: SMALL, carry: 'any', show: 'boxes' },
    lesson: ['Sometimes a box holds more than you expect.', '27 × 4: 20 × 4 = 80 and 7 × 4 = 28.', '80 + 28 = 108. Boxes always work.'],
    lessonExample: [27, 4],
    creature: 'brimble',
  },
  {
    id: 'in-your-head',
    land: 'boxwood',
    name: 'In your head',
    goal: 'Two-digit times one-digit, no boxes shown',
    spec: { type: 'multiply', aDigits: 2, multipliers: SMALL, carry: 'any', show: 'plain' },
    lesson: ['Now picture the boxes in your head.', 'Want to see them? Tap the lamp and they pop up.'],
    creature: 'noggin',
  },
  {
    id: 'lost-digit',
    land: 'boxwood',
    name: 'Lost digit',
    goal: 'Find the missing digit',
    spec: { type: 'missing', aDigits: 2, multipliers: SMALL, blanks: 1, where: ['a'] },
    lesson: ['A digit has gone missing!', 'Try a digit. Your buddy will say if it is too big or too small.'],
    creature: 'wisp',
  },
  {
    id: 'three-boxes',
    land: 'peaks',
    name: 'Three boxes',
    goal: 'Three-digit numbers in three boxes',
    spec: { type: 'multiply', aDigits: 3, multipliers: [2, 3, 4], carry: 'none', show: 'boxes' },
    lesson: ['A three-digit number has three parts.', '213 = 200 + 10 + 3, so 213 × 3 needs three boxes.', '600 + 30 + 9 = 639.'],
    lessonExample: [213, 3],
    creature: 'trigg',
  },
  {
    id: 'big-boxes',
    land: 'peaks',
    name: 'Big boxes',
    goal: 'Three boxes with bigger numbers',
    spec: { type: 'multiply', aDigits: 3, multipliers: SMALL, carry: 'any', show: 'boxes' },
    lesson: ['The same three boxes, with bigger numbers.', 'Use the hundreds trick and the tens trick in each box.'],
    lessonExample: [246, 4],
    creature: 'bulko',
  },
  {
    id: 'zero-inside',
    land: 'peaks',
    name: 'Zero inside',
    goal: 'Numbers with a zero, like 304',
    spec: { type: 'multiply', aDigits: 3, multipliers: SMALL, carry: 'any', zero: true, show: 'boxes' },
    lesson: ['304 has no tens at all.', 'So it only needs two boxes: 300 and 4.'],
    lessonExample: [304, 5],
    creature: 'nilly',
  },
  {
    id: 'on-your-own',
    land: 'peaks',
    name: 'On your own',
    goal: 'Three-digit times one-digit, no boxes shown',
    spec: { type: 'multiply', aDigits: 3, multipliers: SMALL, carry: 'any', show: 'plain' },
    lesson: ['You know the boxes now. Try without them.', 'The lamp still opens them if you want.'],
    creature: 'lonnie',
  },
  {
    id: 'lost-digit-2',
    land: 'peaks',
    name: 'Lost digit 2',
    goal: 'Find the missing digit in a big number',
    spec: { type: 'missing', aDigits: 3, multipliers: SMALL, blanks: 1, where: ['a'] },
    lesson: ['A digit is missing from a three-digit number.', 'Try one, and listen: too big or too small?'],
    creature: 'quib',
  },
  {
    id: 'big-tables',
    land: 'bay',
    name: 'Big tables',
    goal: 'Times tables for 6, 7, 8 and 9',
    spec: { type: 'fact', tables: BIG },
    lesson: ['Time for the big tables: 6, 7, 8 and 9.', 'Tap the lamp to see the dots whenever you like.'],
    creature: 'septa',
  },
  {
    id: 'big-times-boxes',
    land: 'bay',
    name: 'Big times boxes',
    goal: 'Three boxes, times 6, 7, 8 or 9',
    spec: { type: 'multiply', aDigits: 3, multipliers: BIG, carry: 'any', show: 'boxes' },
    lesson: ['Big tables in three boxes.', '246 × 7: 200 × 7, then 40 × 7, then 6 × 7.'],
    lessonExample: [246, 7],
    creature: 'octabo',
  },
  {
    id: 'big-times-solo',
    land: 'bay',
    name: 'Big times solo',
    goal: 'Times 6, 7, 8 or 9, no boxes shown',
    spec: { type: 'multiply', aDigits: 3, multipliers: BIG, carry: 'any', show: 'plain' },
    lesson: ['The biggest ones yet, on your own.', 'The lamp is always there.'],
    creature: 'hexi',
  },
  {
    id: 'lost-multiplier',
    land: 'bay',
    name: 'Lost multiplier',
    goal: 'Find the missing number',
    spec: { type: 'missing', aDigits: 3, multipliers: ALL, blanks: 1, where: ['b', 'p'] },
    lesson: ['This time the number you multiply by may be missing.', 'Look at the ones digits for a clue.'],
    creature: 'mully',
  },
  {
    id: 'two-lost-digits',
    land: 'puzzle',
    name: 'Two lost digits',
    goal: 'Two digits are missing',
    spec: { type: 'missing', aDigits: 3, multipliers: ALL, blanks: 2, where: ['a', 'p'] },
    lesson: ['Two digits are missing, but only one pair fits.', 'Start with the ones digit.'],
    creature: 'twyn',
  },
  {
    id: 'tile-puzzle',
    land: 'puzzle',
    name: 'Tile puzzle',
    goal: 'Place every digit tile once',
    spec: { type: 'tiles', aDigits: 2, multipliers: ALL },
    lesson: ['Every tile is different. Use each one once.', 'Tap a tile to put it in the glowing box. Tap a box to take it back.'],
    creature: 'tyle',
  },
  {
    id: 'four-boxes',
    land: 'puzzle',
    name: 'Four boxes',
    goal: 'Two-digit times two-digit',
    spec: { type: 'grid', aDigits: 2 },
    lesson: ['Two-digit times two-digit needs four boxes.', '23 × 14: break 23 into 20 and 3, and 14 into 10 and 4.'],
    lessonExample: [23, 14],
    creature: 'quadro',
  },
  {
    id: 'six-boxes',
    land: 'puzzle',
    name: 'Six boxes',
    goal: 'Three-digit times two-digit',
    spec: { type: 'grid', aDigits: 3 },
    lesson: ['Three parts across and two parts down makes six boxes.', 'Fill them one at a time. You know every trick.'],
    lessonExample: [124, 12],
    creature: 'sixten',
  },
  {
    id: 'grand-mix',
    land: 'puzzle',
    name: 'Grand mix',
    goal: 'A bit of everything',
    spec: {
      type: 'mix',
      parts: [
        { type: 'multiply', aDigits: 3, multipliers: ALL, carry: 'any', show: 'plain' },
        { type: 'multiply', aDigits: 3, multipliers: ALL, carry: 'any', zero: true, show: 'plain' },
        { type: 'missing', aDigits: 3, multipliers: ALL, blanks: 1, where: ['a', 'b'] },
        { type: 'tiles', aDigits: 2, multipliers: ALL },
        { type: 'grid', aDigits: 2 },
      ],
    },
    lesson: ['Everything you have learned, all mixed up.', 'Take your time. There is no clock.'],
    creature: 'grando',
  },
];

export function stageById(id: string): Stage | undefined {
  return STAGES.find((stage) => stage.id === id);
}

export function landById(id: string): Land {
  return LANDS.find((land) => land.id === id) ?? LANDS[0]!;
}
