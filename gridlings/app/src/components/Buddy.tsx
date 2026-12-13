/** The child's own Gridling and its speech bubble: the question, hints and cheers. Poke it and it giggles. */
import { useState } from 'react';
import type { Creature } from '../../shared/creatures';
import { play } from '../sound';
import { canSpeak, speak } from '../speech';
import { Gridling } from './Gridling';
import { Icon } from './Icon';

interface Props {
  creature: Creature;
  /** The Gridling's level: how big it is and what it wears. */
  level: number;
  words: string;
  /** Happy hop (a right answer). */
  happy?: boolean;
  /** Show the lamp; called when it is tapped. */
  onHint?: () => void;
  hintLabel?: string;
}

/** A mouse or touch tap must not leave keyboard focus on these buttons, or Enter would press them again instead of Check. */
function keepFocus(event: React.MouseEvent): void {
  event.preventDefault();
}

export function Buddy({ creature, level, words, happy = false, onHint, hintLabel = 'Help me' }: Props) {
  const [pokes, setPokes] = useState(0);
  return (
    <div className="buddy">
      <button
        type="button"
        onMouseDown={keepFocus}
        className={happy ? 'buddy-pic happy' : 'buddy-pic'}
        onClick={() => {
          play('giggle');
          setPokes((n) => n + 1);
        }}
        aria-label={`Tickle ${creature.name}`}
      >
        {/* A new key on every poke replays the wiggle. */}
        <span className={pokes > 0 ? 'wiggle' : undefined} key={pokes}>
          <Gridling creature={creature} smart={level} mood={happy ? 'happy' : undefined} size={72} title={`${creature.name}, your Gridling`} />
        </span>
      </button>
      <div className="bubble">
        <p className="bubble-words" aria-live="polite">
          {words}
        </p>
        <div className="bubble-tools">
          {canSpeak() && (
            <button type="button" onMouseDown={keepFocus} className="tool" onClick={() => speak(words)} aria-label="Read it to me">
              <Icon name="speaker" size={26} />
            </button>
          )}
          {onHint && (
            <button
              type="button"
              onMouseDown={keepFocus}
              className="tool lamp"
              onClick={() => {
                play('open');
                onHint();
              }}
              aria-label={hintLabel}
            >
              <Icon name="lamp" size={26} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
