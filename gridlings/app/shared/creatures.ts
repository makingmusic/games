/**
 * The Gridlings: every name, line and look is our own. A Gridling is drawn
 * by code from these traits (src/components/Gridling.tsx); there are no
 * image files.
 */
export type Body = 'blob' | 'egg' | 'box' | 'drop' | 'bean' | 'bun';
export type Top = 'none' | 'horns' | 'antennae' | 'ears' | 'tuft' | 'spikes';
export type Mouth = 'smile' | 'fang' | 'o' | 'grin' | 'tongue';
export type Pattern = 'none' | 'spots' | 'stripes' | 'grid';

export interface Creature {
  id: string;
  name: string;
  /** One line a child can read. */
  likes: string;
  body: Body;
  /** Colour wheel angle, 0 to 359. */
  hue: number;
  eyes: 1 | 2 | 3;
  top: Top;
  mouth: Mouth;
  pattern: Pattern;
  /** Sparks needed for a bonus Gridling; absent for stage Gridlings. */
  bonusAt?: number;
}

export const CREATURES: readonly Creature[] = [
  { id: 'dottle', name: 'Dottle', likes: 'Loves counting dots.', body: 'blob', hue: 150, eyes: 2, top: 'antennae', mouth: 'smile', pattern: 'spots' },
  { id: 'tenno', name: 'Tenno', likes: 'Does everything in tens.', body: 'bean', hue: 205, eyes: 2, top: 'ears', mouth: 'grin', pattern: 'stripes' },
  { id: 'hundo', name: 'Hundo', likes: 'Thinks 100 is a small number.', body: 'bun', hue: 28, eyes: 2, top: 'horns', mouth: 'fang', pattern: 'none' },
  { id: 'splitch', name: 'Splitch', likes: 'Takes numbers apart to look inside.', body: 'drop', hue: 285, eyes: 1, top: 'tuft', mouth: 'o', pattern: 'none' },
  { id: 'boxby', name: 'Boxby', likes: 'Sleeps in a box with two rooms.', body: 'box', hue: 45, eyes: 2, top: 'ears', mouth: 'smile', pattern: 'grid' },
  { id: 'brimble', name: 'Brimble', likes: 'Always carries a spare ten.', body: 'blob', hue: 340, eyes: 2, top: 'spikes', mouth: 'tongue', pattern: 'none' },
  { id: 'noggin', name: 'Noggin', likes: 'Keeps its boxes in its head.', body: 'egg', hue: 180, eyes: 3, top: 'none', mouth: 'grin', pattern: 'spots' },
  { id: 'wisp', name: 'Wisp', likes: 'Finds things that go missing.', body: 'drop', hue: 230, eyes: 2, top: 'antennae', mouth: 'o', pattern: 'stripes' },
  { id: 'trigg', name: 'Trigg', likes: 'Has three of everything.', body: 'bun', hue: 100, eyes: 3, top: 'spikes', mouth: 'smile', pattern: 'none' },
  { id: 'bulko', name: 'Bulko', likes: 'The bigger the box, the better.', body: 'box', hue: 12, eyes: 2, top: 'horns', mouth: 'grin', pattern: 'none' },
  { id: 'nilly', name: 'Nilly', likes: 'Collects zeros. Has loads.', body: 'egg', hue: 265, eyes: 1, top: 'ears', mouth: 'smile', pattern: 'spots' },
  { id: 'lonnie', name: 'Lonnie', likes: 'Tries first, then asks.', body: 'bean', hue: 60, eyes: 2, top: 'tuft', mouth: 'tongue', pattern: 'none' },
  { id: 'quib', name: 'Quib', likes: 'Asks "too big or too small?"', body: 'blob', hue: 195, eyes: 2, top: 'horns', mouth: 'o', pattern: 'stripes' },
  { id: 'septa', name: 'Septa', likes: 'Knows 7 × 8 is 56. Ask it!', body: 'drop', hue: 320, eyes: 2, top: 'ears', mouth: 'fang', pattern: 'spots' },
  { id: 'octabo', name: 'Octabo', likes: 'Wishes it had eight arms.', body: 'bun', hue: 250, eyes: 2, top: 'antennae', mouth: 'grin', pattern: 'grid' },
  { id: 'hexi', name: 'Hexi', likes: 'Is never scared of a 9.', body: 'box', hue: 130, eyes: 1, top: 'spikes', mouth: 'smile', pattern: 'none' },
  { id: 'mully', name: 'Mully', likes: 'Checks the ones digit first.', body: 'egg', hue: 20, eyes: 2, top: 'tuft', mouth: 'tongue', pattern: 'stripes' },
  { id: 'twyn', name: 'Twyn', likes: 'Solves puzzles in pairs.', body: 'bean', hue: 300, eyes: 2, top: 'horns', mouth: 'smile', pattern: 'spots' },
  { id: 'tyle', name: 'Tyle', likes: 'Uses every tile just once.', body: 'box', hue: 215, eyes: 3, top: 'none', mouth: 'o', pattern: 'grid' },
  { id: 'quadro', name: 'Quadro', likes: 'Four boxes, four snacks.', body: 'blob', hue: 80, eyes: 2, top: 'ears', mouth: 'grin', pattern: 'grid' },
  { id: 'sixten', name: 'Sixten', likes: 'Says six boxes is a feast.', body: 'bun', hue: 165, eyes: 3, top: 'horns', mouth: 'fang', pattern: 'stripes' },
  { id: 'grando', name: 'Grando', likes: 'Has seen every kind of question.', body: 'egg', hue: 40, eyes: 2, top: 'spikes', mouth: 'grin', pattern: 'spots' },
  { id: 'glim', name: 'Glim', likes: 'Is made of sparks.', body: 'drop', hue: 52, eyes: 2, top: 'antennae', mouth: 'smile', pattern: 'none', bonusAt: 150 },
  { id: 'embre', name: 'Embre', likes: 'Glows when you get three in a row.', body: 'blob', hue: 5, eyes: 1, top: 'tuft', mouth: 'grin', pattern: 'stripes', bonusAt: 400 },
  { id: 'zapple', name: 'Zapple', likes: 'The rarest Gridling of all.', body: 'bean', hue: 275, eyes: 3, top: 'antennae', mouth: 'tongue', pattern: 'grid', bonusAt: 800 },
];

/**
 * The three eggs a child chooses from at the very start. The one they pick is
 * their own Gridling: the buddy that talks them through every question and
 * grows with every spark (PET_LEVELS in progress.ts). Not part of the Den's
 * collection, which counts the friends hatched along the trail.
 */
export const STARTERS: readonly Creature[] = [
  { id: 'nibbo', name: 'Nibbo', likes: 'Nibbles numbers for breakfast.', body: 'blob', hue: 200, eyes: 2, top: 'antennae', mouth: 'smile', pattern: 'none' },
  { id: 'fizzle', name: 'Fizzle', likes: 'Fizzes when it gets one right.', body: 'drop', hue: 325, eyes: 2, top: 'tuft', mouth: 'grin', pattern: 'spots' },
  { id: 'wobb', name: 'Wobb', likes: 'Wobbles when it is thinking.', body: 'bean', hue: 32, eyes: 2, top: 'ears', mouth: 'tongue', pattern: 'stripes' },
];

export function isStarter(id: unknown): id is string {
  return typeof id === 'string' && STARTERS.some((creature) => creature.id === id);
}

export function creatureById(id: string): Creature | undefined {
  return CREATURES.find((creature) => creature.id === id) ?? STARTERS.find((creature) => creature.id === id);
}

export const BONUS_CREATURES = CREATURES.filter((creature) => creature.bonusAt !== undefined);
