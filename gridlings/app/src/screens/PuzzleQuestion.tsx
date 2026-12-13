/**
 * A missing-digit or digit-tile puzzle. The rules live in
 * shared/puzzleplay.ts; this draws the state and passes taps on.
 */
import { useEffect, useReducer, useRef } from 'react';
import type { Creature } from '../../shared/creatures';
import type { PuzzleProblem } from '../../shared/generate';
import { areaModel } from '../../shared/place';
import type { PuzzleGroup } from '../../shared/puzzle';
import { puzzleReducer, startPuzzle, type PuzzleAction } from '../../shared/puzzleplay';
import { Boxes } from '../components/Boxes';
import { Buddy } from '../components/Buddy';
import { Keypad } from '../components/Keypad';
import { play } from '../sound';
import { puzzleWords } from '../words';
import type { Outcome } from './NumberQuestion';

interface Props {
  problem: PuzzleProblem;
  buddy: Creature;
  /** The buddy's level: how big it is and what it wears. */
  level: number;
  /** Called once, the moment the puzzle is solved (or its last blank revealed). */
  onSolved(outcome: Outcome): void;
  /** Called when the child moves on. */
  onDone(outcome: Outcome): void;
}

const GROUP_NAME: Record<PuzzleGroup, string> = { a: 'first number', b: 'second number', p: 'answer' };

export function PuzzleQuestion({ problem, buddy, level, onSolved, onDone }: Props) {
  const [state, dispatch] = useReducer(puzzleReducer, problem, startPuzzle);

  const act = (action: PuzzleAction) => {
    if (!state.solved) dispatch(action);
    else if (action.type === 'check') onDone({ mistakes: state.mistakes, helped: state.helped });
  };

  // Sounds follow what changed.
  const previous = useRef(state);
  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before === state) return;
    if (state.solved && !before.solved) {
      play(state.helped ? 'box' : 'right');
      onSolved({ mistakes: state.mistakes, helped: state.helped });
    } else if (state.wrongCount > before.wrongCount) play('again');
    else if (state.fill !== before.fill) play('tap');
  }, [state, onSolved]);

  // A real keyboard works too: digits, Backspace, Enter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      let action: PuzzleAction;
      if (/^[0-9]$/.test(event.key)) {
        const tiles = state.problem.shape.tiles;
        if (tiles) {
          // In a tile puzzle a digit key places the first free tile with that digit.
          const tile = tiles.findIndex((digit, i) => digit === Number(event.key) && !state.tileAt.includes(i));
          if (tile < 0) return;
          action = { type: 'tile', tile };
        } else action = { type: 'digit', digit: Number(event.key) };
      } else if (event.key === 'Backspace') action = { type: 'erase' };
      else if (event.key === 'Enter') {
        if (document.activeElement instanceof HTMLButtonElement) return;
        action = { type: 'check' };
      } else return;
      event.preventDefault();
      if (!state.solved) dispatch(action);
      else if (action.type === 'check') onDone({ mistakes: state.mistakes, helped: state.helped });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, onDone]);

  const { shape } = problem;
  let blank = -1;
  const cells = shape.cells.map((cell, index) => {
    const at = cell.given === null ? ++blank : -1;
    return { ...cell, index, blank: at };
  });
  const group = (name: PuzzleGroup) => cells.filter((cell) => cell.group === name);
  const wrongNow = state.feedback?.kind === 'wrong';
  // The "use boxes" clue comes with the empty boxes to work in.
  const clue = state.feedback?.kind === 'clue' || state.feedback?.kind === 'wrong' ? state.feedback.clue : null;
  const boxesClue = clue?.kind === 'boxes' ? clue : null;

  const renderGroup = (name: PuzzleGroup) => (
    <span className="number" role="group" aria-label={GROUP_NAME[name]}>
      {group(name).map((cell) => {
        if (cell.blank < 0) {
          return (
            <span className="digit" key={cell.index}>
              {cell.given}
            </span>
          );
        }
        const digit = state.fill[cell.blank];
        const locked = state.locked[cell.blank];
        const active = !state.solved && cell.blank === state.active;
        return (
          <button
            type="button"
            key={`${cell.index}-${wrongNow ? state.wrongCount : 0}`}
            className={`digit blank${active ? ' active' : ''}${locked ? ' locked' : ''}${state.solved ? ' done' : ''}${wrongNow && !locked ? ' wobble' : ''}`}
            onClick={() => act({ type: 'select', blank: cell.blank })}
            disabled={state.solved || locked}
            aria-label={`Empty box in the ${GROUP_NAME[name]}${digit === null || digit === undefined ? '' : `, holding ${digit}`}`}
          >
            {digit ?? ''}
          </button>
        );
      })}
    </span>
  );

  return (
    <>
      <div className="play-main">
        <Buddy
          creature={buddy}
          level={level}
          words={puzzleWords(state)}
          happy={state.solved && !state.helped}
          onHint={state.solved ? undefined : () => act({ type: 'hint' })}
          hintLabel={state.clueIndex >= 0 ? 'Give me another clue' : 'Give me a clue'}
        />
        <div className="question">
          <div className="equation puzzle">
            {renderGroup('a')}
            <span>×</span>
            {renderGroup('b')}
            <span>=</span>
            {renderGroup('p')}
          </div>
          {boxesClue && !state.solved && <Boxes model={areaModel(boxesClue.a, boxesClue.b)} values={[]} active={-1} entry="" />}
        </div>
      </div>
      <div className="play-pad">
        <Keypad
          onDigit={(digit) => act({ type: 'digit', digit })}
          onErase={() => act({ type: 'erase' })}
          onCheck={() => act({ type: 'check' })}
          solved={state.solved}
          tiles={shape.tiles ? shape.tiles.map((digit, i) => ({ digit, used: state.tileAt.includes(i) })) : undefined}
          onTile={(tile) => act({ type: 'tile', tile })}
        />
      </div>
    </>
  );
}
