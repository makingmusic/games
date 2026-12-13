/**
 * A question whose answer is one number: a multiplication (plain or in
 * boxes) or a place-value split. All the rules live in shared/numeric.ts;
 * this draws the state and passes taps on.
 */
import { useEffect, useReducer, useRef } from 'react';
import type { Creature } from '../../shared/creatures';
import type { MultiplyProblem, SplitProblem } from '../../shared/generate';
import { currentView, numericReducer, startNumeric, type NumericAction } from '../../shared/numeric';
import { Boxes, Dots } from '../components/Boxes';
import { Buddy } from '../components/Buddy';
import { HelpPicture } from '../components/HelpPicture';
import { Keypad } from '../components/Keypad';
import { play } from '../sound';
import { numericWords } from '../words';

export interface Outcome {
  mistakes: number;
  helped: boolean;
}

interface Props {
  problem: MultiplyProblem | SplitProblem;
  buddy: Creature;
  /** The buddy's level: how big it is and what it wears. */
  level: number;
  /** Called once, the moment the answer is right (or filled in). */
  onSolved(outcome: Outcome): void;
  /** Called when the child moves on. */
  onDone(outcome: Outcome): void;
}

function Slot({ text, active, wrongCount, done, wobble }: { text: string; active: boolean; wrongCount: number; done: boolean; wobble: boolean }) {
  const shake = active && wobble;
  return (
    // A new key on a wrong try restarts the wobble animation.
    <span className={`slot${active ? ' active' : ''}${done ? ' done' : ''}${shake ? ' wobble' : ''}`} key={shake ? wrongCount : 'slot'}>
      {text || '?'}
    </span>
  );
}

export function NumberQuestion({ problem, buddy, level, onSolved, onDone }: Props) {
  const [state, dispatch] = useReducer(numericReducer, problem, startNumeric);

  const act = (action: NumericAction) => {
    if (!state.solved) dispatch(action);
    else if (action.type === 'check') onDone({ mistakes: state.mistakes, helped: state.helped });
  };

  // Sounds follow what changed; the round hears about the answer the moment it is right.
  const previous = useRef(state);
  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before === state) return;
    if (state.solved && !before.solved) {
      play(state.helped ? 'box' : 'right');
      onSolved({ mistakes: state.mistakes, helped: state.helped });
    } else if (state.wrongCount > before.wrongCount) play('again');
    else if (state.boxes.filter((box) => box !== null).length > before.boxes.filter((box) => box !== null).length) play('box');
    else if (state.entry !== before.entry) play('tap');
  }, [state, onSolved]);

  // Keep the answer being typed in view when the question is taller than the screen.
  const main = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    main.current?.querySelector('.slot.active, .box.active')?.scrollIntoView({ block: 'nearest' });
  }, [state.active, state.boxesOpen, state.helpIndex, state.solved]);

  // A real keyboard works too: digits, Backspace, Enter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      let action: NumericAction;
      if (/^[0-9]$/.test(event.key)) action = { type: 'digit', digit: Number(event.key) };
      else if (event.key === 'Backspace') action = { type: 'erase' };
      else if (event.key === 'Enter') {
        // Enter on a focused button also clicks it: leave that to the button.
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

  const { model, boxesOpen } = state;
  const view = currentView(state);
  const onFinal = !boxesOpen || state.active === -1;
  const finalText = state.solved ? String(problem.answer) : onFinal ? state.entry : '';
  // Wobble the answer box right after a wrong try, until the child types again.
  const missed = state.feedback?.kind === 'slip' || state.feedback?.kind === 'split-miss' || (state.feedback?.kind === 'method' && state.feedback.after === 'miss');
  const wobble = state.wrongCount > 0 && state.entry === '' && !state.solved && (missed || state.feedback?.kind === 'opened');
  const slot = <Slot text={finalText} active={onFinal && !state.solved} wrongCount={state.wrongCount} done={state.solved} wobble={wobble} />;

  return (
    <>
      <div className="play-main" ref={main}>
        <Buddy
          creature={buddy}
          level={level}
          words={numericWords(state)}
          happy={state.solved && !state.helped}
          onHint={state.solved ? undefined : () => act({ type: 'hint' })}
          hintLabel={boxesOpen || state.helpIndex >= 0 ? 'Show me another way' : 'Show me a picture'}
        />
        <div className="question">
          {problem.kind === 'split' ? (
            <div className="equation split">
              {problem.hidden === 'whole' ? (
                <>
                  <span>{problem.parts.join(' + ')}</span>
                  <span>=</span>
                  {slot}
                </>
              ) : (
                <>
                  <span>{problem.n}</span>
                  <span>=</span>
                  {problem.parts.map((part, i) => (
                    <span key={part} className="split-part">
                      {i > 0 && <span className="plus">+</span>}
                      {i === problem.hidden ? slot : <span>{part}</span>}
                    </span>
                  ))}
                </>
              )}
            </div>
          ) : boxesOpen && model ? (
            <>
              <div className="equation small">
                <span>{problem.a}</span>
                <span>×</span>
                <span>{problem.b}</span>
              </div>
              {/* The whole sum as dots, until a closer picture of one box takes its place. */}
              {problem.dots && !view && problem.a <= 30 && problem.b <= 6 && <Dots rows={problem.b} cols={problem.a} splitAt={Math.floor(problem.a / 10) * 10} />}
              {view && !state.solved && <HelpPicture view={view} />}
              <Boxes model={model} values={state.boxes} active={state.active} entry={state.entry} wrongCount={state.wrongCount} wobble={wobble} />
              <div className={state.active === -1 || state.solved ? 'equation sum' : 'equation sum resting'}>
                {model.cells.map((cell, i) => (
                  <span key={`${cell.row}-${cell.col}`} className="split-part">
                    {i > 0 && <span className="plus">+</span>}
                    <span className={state.boxes[i] === null ? 'term empty' : 'term'}>{state.boxes[i] ?? '?'}</span>
                  </span>
                ))}
                <span>=</span>
                {slot}
              </div>
            </>
          ) : (
            <div className="equation">
              <span>{problem.a}</span>
              <span>×</span>
              <span>{problem.b}</span>
              <span>=</span>
              {slot}
            </div>
          )}
          {view && !(boxesOpen && model) && <HelpPicture view={view} />}
        </div>
      </div>
      <div className="play-pad">
        <Keypad onDigit={(digit) => act({ type: 'digit', digit })} onErase={() => act({ type: 'erase' })} onCheck={() => act({ type: 'check' })} solved={state.solved} />
      </div>
    </>
  );
}
