/**
 * The very first screen: pick an egg, tap it open, meet your own Gridling,
 * and learn the point of the game: solve puzzles to make sparks, and sparks
 * make your Gridling grow big and clever.
 */
import { useState } from 'react';
import { STARTERS, type Creature } from '../../shared/creatures';
import { Egg, Gridling, HatchEgg } from '../components/Gridling';
import { Icon } from '../components/Icon';
import { play } from '../sound';
import { canSpeak, speak } from '../speech';

const TAPS_TO_HATCH = 3;

function Say({ text }: { text: string }) {
  if (!canSpeak()) return null;
  return (
    <button type="button" className="tool" onClick={() => speak(text)} aria-label="Read it to me">
      <Icon name="speaker" size={26} />
    </button>
  );
}

export function Intro({ onDone }: { onDone(petId: string): void }) {
  const [chosen, setChosen] = useState<Creature | null>(null);
  const [taps, setTaps] = useState(0);
  const hatched = chosen !== null && taps >= TAPS_TO_HATCH;

  if (!chosen) {
    const text = 'Pick an egg! A baby Gridling is waiting inside.';
    return (
      <div className="intro">
        <h1>Pick an egg!</h1>
        <p className="intro-line">
          A baby Gridling is waiting inside. <Say text={text} />
        </p>
        <div className="intro-eggs">
          {STARTERS.map((starter, i) => (
            <button
              type="button"
              key={starter.id}
              className="intro-egg"
              style={{ animationDelay: `${i * 0.25}s` }}
              onClick={() => {
                play('open');
                setChosen(starter);
              }}
              aria-label={`Egg ${i + 1}`}
            >
              <Egg hue={starter.hue} size={104} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!hatched) {
    const text = 'Tap the egg to help it hatch!';
    return (
      <div className="intro">
        <h1>Tap the egg!</h1>
        <p className="intro-line">
          Tap, tap, tap to help it hatch. <Say text={text} />
        </p>
        <HatchEgg
          hue={chosen.hue}
          size={190}
          taps={taps}
          label="Tap the egg to crack it"
          onTap={() => {
            const next = taps + 1;
            play(next >= TAPS_TO_HATCH ? 'hatch' : 'crack');
            setTaps(next);
          }}
        />
        <div className="intro-taps" aria-hidden="true">
          {Array.from({ length: TAPS_TO_HATCH }, (_, i) => (
            <span key={i} className={i < taps ? 'tap-dot on' : 'tap-dot'} />
          ))}
        </div>
      </div>
    );
  }

  const { name } = chosen;
  const story = `It is ${name}! ${name} is a baby Gridling, and ${name} is yours. Your job: help ${name} grow big and clever. Solve puzzles to make sparks. Sparks are brain food: they make ${name} grow. And every stage has a new friend to hatch!`;
  return (
    <div className="intro">
      <div className="pop">
        <Gridling creature={chosen} smart={1} mood="happy" size={150} />
      </div>
      <h1>It is {name}!</h1>
      <p className="intro-line">
        {name} is a baby Gridling, and {name} is yours. <Say text={story} />
      </p>
      <div className="intro-card">
        <h2>Your job: help {name} grow big and clever!</h2>
        <ol className="intro-steps">
          <li>
            <span className="intro-icon">
              <Icon name="spark" size={34} />
            </span>
            <span>
              Solve puzzles to make <b>sparks</b>.
            </span>
          </li>
          <li>
            <span className="intro-grow" aria-hidden="true">
              <Gridling creature={chosen} smart={1} size={44} />
              <Icon name="next" size={18} />
              <Gridling creature={chosen} smart={3} size={56} />
              <Icon name="next" size={18} />
              <Gridling creature={chosen} smart={5} size={64} />
              <Icon name="next" size={18} />
              <Gridling creature={chosen} smart={9} size={64} />
            </span>
            <span>
              Sparks are brain food. They make {name} <b>grow</b> and get <b>smarter</b>!
            </span>
          </li>
          <li>
            <span className="intro-icon">
              <Egg hue={140} size={44} />
            </span>
            <span>
              Every stage has a <b>new friend</b> to hatch.
            </span>
          </li>
        </ol>
      </div>
      <button
        type="button"
        className="btn primary big"
        onClick={() => {
          play('open');
          onDone(chosen.id);
        }}
      >
        Let&apos;s go! <Icon name="next" />
      </button>
    </div>
  );
}
