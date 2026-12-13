/**
 * The buddy's words: what a child reads (or hears) at each moment of a
 * question. Short sentences, never "wrong". Pure functions of the play state.
 */
import type { HelpView, NumericState } from '../shared/numeric';
import { digitsOf, placeParts } from '../shared/place';
import type { PuzzleClue, PuzzlePlay } from '../shared/puzzleplay';

const CHEERS = ['Yes! You got it!', 'Brilliant!', 'Spot on!', 'Super work!', 'That is it!', 'Wow, well done!', 'Perfect!'];

/** A cheer chosen by the question, so it does not change while the screen re-draws. */
export function cheer(key: string): string {
  let sum = 0;
  for (const char of key) sum = (sum * 31 + char.charCodeAt(0)) >>> 0;
  return CHEERS[sum % CHEERS.length]!;
}

const UNIT = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];

/** Skip counting up to, but not giving, the answer: "3, 6, 9, 12, 15, …". */
export function skipCount(step: number, times: number): string {
  const shown = Array.from({ length: Math.max(0, times - 1) }, (_, i) => String(step * (i + 1)));
  return shown.length > 0 ? `${shown.join(', ')}, …` : '…';
}

/** Adding the boxes: the biggest first, the last one counted on. */
function runningWords(values: number[]): string {
  if (values.length < 2) return 'Add them up.';
  if (values.length === 2) {
    const [big, small] = [values[0]!, values[1]!];
    const parts = placeParts(small);
    if (parts.length === 2) return `${big} + ${parts[0]} = ${big + parts[0]!}. Now add ${parts[1]} more.`;
    return `Start at ${big} and count on ${small}.`;
  }
  const before = values.slice(0, -1).reduce((sum, value) => sum + value, 0);
  return `${values.slice(0, -1).join(' + ')} = ${before}. Now add ${values[values.length - 1]} more.`;
}

function blocksWords(n: number): string {
  const digits = digitsOf(n);
  const [h, t, o] = [digits[digits.length - 3] ?? 0, digits[digits.length - 2] ?? 0, digits[digits.length - 1] ?? 0];
  const parts: string[] = [];
  if (h > 0) parts.push(`${h} big ${h === 1 ? 'square' : 'squares'} of 100`);
  if (t > 0) parts.push(`${t} ${t === 1 ? 'stick' : 'sticks'} of 10`);
  if (o > 0) parts.push(`${o} ${o === 1 ? 'one' : 'ones'}`);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? 'nothing');
  return `${n} is ${list}.`;
}

/** The sentence that goes with one way of seeing a sum. It never gives the answer away. */
export function viewWords(view: HelpView): string {
  switch (view.kind) {
    case 'rows':
      if (view.flipped) return `Flip it round! ${view.rows} rows of ${view.cols} is the same number. Count in ${view.cols}s: ${skipCount(view.cols, view.rows)}`;
      return `Here are ${view.rows} rows of ${view.cols}. Count in ${view.cols}s: ${skipCount(view.cols, view.rows)}`;
    case 'jumps':
      return `Hop along the line: ${view.times} ${view.times === 1 ? 'hop' : 'hops'} of ${view.step}. Where do you land?`;
    case 'split5': {
      const rest = view.cols - 5;
      return `Break ${view.cols} into 5 and ${rest}. ${view.rows} × 5 = ${view.rows * 5} and ${view.rows} × ${rest} = ${view.rows * rest}. Add them!`;
    }
    case 'units':
      return `Do ${view.c} × ${view.r} first. The answer is that many ${UNIT[view.zeros] ?? 'ones'}.`;
    case 'rods': {
      const [thing, unit] = view.zeros === 2 ? ['square', 'hundreds'] : ['stick', 'tens'];
      return `Each ${thing} is ${10 ** view.zeros}. Count them: ${view.rows} ${view.rows === 1 ? 'row' : 'rows'} of ${view.perRow}. That many ${unit}!`;
    }
    case 'repeat':
      return `It is ${Array.from({ length: view.times }, () => view.value).join(' + ')}. Add them up.`;
    case 'shift':
      return `Times 10 is a trick: every digit moves one place. Write ${view.value} with a zero on the end.`;
    case 'chart':
      return 'Look at the chart: each digit has its own place.';
    case 'blocks':
      return blocksWords(view.n);
    case 'running':
      return runningWords(view.values);
    case 'stack':
      return 'Line them up. Add the ones first, then the tens, then the hundreds.';
  }
}

/** The question itself, read plainly. */
export function numericQuestion(state: NumericState): string {
  const { problem } = state;
  if (problem.kind === 'split') {
    return problem.hidden === 'whole' ? 'Put the parts together. What number is it?' : `What is the missing part of ${problem.n}?`;
  }
  if (state.boxesOpen && state.model) {
    if (state.active >= 0) {
      const cell = state.model.cells[state.active]!;
      return `Fill the glowing box: ${cell.colPart} × ${cell.rowPart}.`;
    }
    return 'Now add the boxes together.';
  }
  return `What is ${problem.a} × ${problem.b}?`;
}

/** What the buddy says now. */
export function numericWords(state: NumericState): string {
  const { problem, feedback } = state;
  if (!feedback) return numericQuestion(state);
  switch (feedback.kind) {
    case 'right':
      return cheer(problem.key);
    case 'box-right':
      return feedback.last ? 'All the boxes are full! Now add them together.' : `Yes! ${numericQuestion(state)}`;
    case 'slip': {
      if (problem.kind !== 'multiply') return 'Not quite. Have another go.';
      const lamp = problem.help === 'dots' ? 'tap the lamp to see the dots' : problem.help === 'tens' ? 'tap the lamp for a trick' : 'tap the lamp for boxes';
      switch (feedback.slip.kind) {
        case 'added':
          return `Careful: that is ${problem.a} + ${problem.b}. The × means "lots of". Try again!`;
        case 'no-carry':
          return `So close! Some tens got left behind. Try again, or ${lamp}.`;
        case 'place-value': {
          const first = placeParts(problem.a)[0]!;
          return `Think what each digit is worth. The ${digitsOf(problem.a)[0]} in ${problem.a} means ${first}. Try again!`;
        }
        case 'part':
          return `Nearly! Check the ${feedback.slip.place} part. Try again, or ${lamp}.`;
        case 'general':
          return `Not quite. Try again, or ${lamp}.`;
      }
      break;
    }
    case 'split-miss':
      return feedback.digit ? 'That is the right digit. But what is it worth in its place?' : 'Not quite. Look at where each digit sits.';
    case 'opened':
      return `Let us use boxes. ${numericQuestion(state)}`;
    case 'method': {
      const start = feedback.after === 'miss' ? 'Not quite. ' : state.helpIndex > 0 ? 'Another way! ' : '';
      return start + viewWords(feedback.view);
    }
    case 'filled':
      if (feedback.final) return `The answer is ${feedback.value}. You will get one like it again soon!`;
      return `This box is ${feedback.value}. ${numericQuestion(state)}`;
  }
  return numericQuestion(state);
}

export function puzzleQuestion(state: PuzzlePlay): string {
  const blanks = state.fill.length;
  if (state.problem.shape.tiles) return 'Use every tile once to make it true.';
  return blanks === 1 ? 'Which digit is missing?' : 'Which digits are missing?';
}

/** One clue, said plainly. */
export function clueWords(clue: PuzzleClue): string {
  switch (clue.kind) {
    case 'ones':
      return `Clue: look at the last digits. ${clue.a} × ${clue.b} must end in ${clue.p}.`;
    case 'boxes':
      return `Clue: you can see both numbers. Work out ${clue.a} × ${clue.b} with boxes.`;
    case 'middle':
      return 'Clue: try 5 first. Too big? Go lower. Too small? Go higher.';
    case 'step':
      return 'Clue: go up or down one digit at a time, and watch for too big or too small.';
    case 'swap':
      return 'Clue: swap two tiles and check again. The last digits must fit.';
  }
}

export function puzzleWords(state: PuzzlePlay): string {
  const { feedback } = state;
  if (!feedback) return puzzleQuestion(state);
  switch (feedback.kind) {
    case 'right':
      return cheer(state.problem.key);
    case 'fill-all':
      return 'Fill every empty box first.';
    case 'clue':
      return clueWords(feedback.clue);
    case 'revealed':
      return feedback.done ? `It was ${feedback.digit}. Now you know!` : `I put in a ${feedback.digit} for you. You do the rest!`;
    case 'wrong': {
      const { detail } = feedback;
      let words: string;
      switch (detail.kind) {
        case 'leading-zero':
          words = 'A number cannot start with 0.';
          break;
        case 'too-big':
          words = `${detail.a} × ${detail.b} makes ${detail.made}. We need ${detail.want}. Too big! Try a smaller digit.`;
          break;
        case 'too-small':
          words = `${detail.a} × ${detail.b} makes ${detail.made}. We need ${detail.want}. Too small! Try a bigger digit.`;
          break;
        case 'mismatch':
          words = `${detail.a} × ${detail.b} makes ${detail.made}. That does not fit yet.`;
          break;
        case 'general':
          words = 'Not yet. Try a different digit.';
          break;
      }
      return feedback.clue ? `${words} ${clueWords(feedback.clue)}` : words;
    }
  }
}
