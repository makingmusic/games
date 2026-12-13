/** Home: the trail through the five lands, with a button for every stage. */
import { useEffect, useRef, useState } from 'react';
import { creatureById, CREATURES, STARTERS } from '../../shared/creatures';
import { LANDS, STAGES } from '../../shared/curriculum';
import { buddyOf, hatchedCount, isOpen, nextStage, petLevel, starsOf, type Save } from '../../shared/progress';
import { Gridling } from '../components/Gridling';
import { Icon, Stars } from '../components/Icon';
import { PetBar } from '../components/PetBar';
import { play, setSound, useSoundOn } from '../sound';

interface Props {
  save: Save;
  onPlay(stageId: string): void;
  onPractice(): void;
  onDen(): void;
  onGrownUps(): void;
}

const HOLD_MS = 2000;

/** A button that only works when held down: a small door a child will not open by accident. */
function HoldButton({ onHeld, children }: { onHeld(): void; children: React.ReactNode }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const start = () => {
    if (timer.current !== null) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onHeld();
    }, HOLD_MS);
  };
  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  useEffect(() => stop, []);
  return (
    <button
      type="button"
      className={holding ? 'btn small hold holding' : 'btn small hold'}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') start();
      }}
      onKeyUp={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </button>
  );
}

export function Trail({ save, onPlay, onPractice, onDen, onGrownUps }: Props) {
  const sound = useSoundOn();
  const next = nextStage(save);
  const buddy = creatureById(buddyOf(save)) ?? STARTERS[0]!;
  const level = petLevel(save.sparks).level;
  const here = useRef<HTMLLIElement | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);

  useEffect(() => {
    here.current?.scrollIntoView({ block: 'center' });
  }, []);

  useEffect(() => {
    if (!nudge) return;
    const timer = window.setTimeout(() => setNudge(null), 2600);
    return () => window.clearTimeout(timer);
  }, [nudge]);

  return (
    <div className="page">
      <header className="top-bar">
        <h1>Gridlings</h1>
        <span className="sparks" role="img" aria-label={`${save.sparks} sparks`}>
          <Icon name="spark" /> {save.sparks}
        </span>
        <button type="button" className="round-btn" onClick={() => setSound(!sound)} aria-label={sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={sound}>
          <Icon name={sound ? 'speaker' : 'mute'} />
        </button>
      </header>

      {/* The child's own Gridling and its brain bar: the point of the game, always in view. */}
      <button type="button" className="pet-strip" onClick={onDen} aria-label={`${buddy.name}, your Gridling. Open the Den`}>
        <Gridling creature={buddy} smart={level} size={60} />
        <span className="pet-strip-text">
          <b>{buddy.name}</b>
          <PetBar sparks={save.sparks} />
        </span>
      </button>

      <main className="trail">
        {LANDS.map((land) => (
          <section className="land" key={land.id} style={{ '--hue': land.hue } as React.CSSProperties} aria-label={land.name}>
            <h2>{land.name}</h2>
            <ol className="nodes">
              {STAGES.filter((stage) => stage.land === land.id).map((stage) => {
                const number = STAGES.indexOf(stage) + 1;
                const open = isOpen(save, stage.id);
                const stars = starsOf(save, stage.id);
                const isNext = next?.id === stage.id;
                return (
                  <li key={stage.id} className={`node-row shift-${number % 4}`} ref={isNext ? here : undefined}>
                    <button
                      type="button"
                      className={`node${open ? '' : ' locked'}${isNext ? ' next' : ''}${stars > 0 ? ' won' : ''}`}
                      aria-label={`Stage ${number}, ${stage.name}. ${open ? `${stars} of 3 stars` : 'Locked'}`}
                      aria-disabled={!open}
                      onClick={() => {
                        if (open) onPlay(stage.id);
                        else {
                          play('again');
                          setNudge('Finish the stage before it first!');
                        }
                      }}
                    >
                      {open ? number : <Icon name="lock" size={30} />}
                    </button>
                    <span className="node-name">{stage.name}</span>
                    <Stars earned={stars} label={false} />
                    {isNext && (
                      <span className="node-buddy" aria-hidden="true">
                        <Gridling creature={buddy} smart={level} size={64} />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
        <div className="trail-end">
          <HoldButton onHeld={onGrownUps}>Grown-ups: hold for 2 seconds</HoldButton>
        </div>
      </main>

      {nudge && (
        <p className="toast" role="status">
          {nudge}
        </p>
      )}

      <nav className="bottom-bar">
        <button type="button" className="btn" onClick={onPractice}>
          Feeding time
        </button>
        <button type="button" className="btn" onClick={onDen}>
          Den {hatchedCount(save)}/{CREATURES.length}
        </button>
      </nav>
    </div>
  );
}
