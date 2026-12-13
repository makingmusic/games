/** The Den: every Gridling hatched so far, and shadows of the ones still to come. */
import { useState } from 'react';
import { creatureById, CREATURES, STARTERS } from '../../shared/creatures';
import { STAGES } from '../../shared/curriculum';
import { buddyOf, growthOf, hatchedCount, PET_LEVELS, petLevel, type Save } from '../../shared/progress';
import { Gridling } from '../components/Gridling';
import { Icon, Stars } from '../components/Icon';
import { PetBar } from '../components/PetBar';
import { play } from '../sound';

export function Den({ save, onBack }: { save: Save; onBack(): void }) {
  const pet = creatureById(buddyOf(save)) ?? STARTERS[0]!;
  const level = petLevel(save.sparks);
  // Poke a Gridling and it jumps.
  const [poked, setPoked] = useState<{ id: string; n: number } | null>(null);
  const poke = (id: string) => {
    play('giggle');
    setPoked((last) => ({ id, n: (last?.n ?? 0) + 1 }));
  };
  return (
    <div className="page">
      <header className="top-bar">
        <button type="button" className="round-btn" onClick={onBack} aria-label="Back to the trail">
          <Icon name="back" />
        </button>
        <h1>The Den</h1>
        <span className="sparks">
          {hatchedCount(save)}/{CREATURES.length}
        </span>
      </header>
      <main className="den">
        <section className="pet-card" aria-label={`${pet.name}, your Gridling`}>
          <button type="button" className="poke" onClick={() => poke(pet.id)} aria-label={`Tickle ${pet.name}`}>
            <span className={poked?.id === pet.id ? 'wiggle' : undefined} key={poked?.id === pet.id ? poked.n : 0}>
              <Gridling creature={pet} smart={level.level} size={140} />
            </span>
          </button>
          <div className="pet-card-text">
            <h2>{pet.name}</h2>
            <p>{pet.likes}</p>
            <PetBar sparks={save.sparks} />
          </div>
          <ol className="ladder">
            {PET_LEVELS.map((step, i) => (
              <li key={step.title} className={i + 1 === level.level ? 'here' : i + 1 < level.level ? 'done' : undefined}>
                <span className="ladder-n">{i + 1}</span>
                <span>
                  {step.title}
                  {step.gift && <small> · gets {step.gift}</small>}
                </span>
                <span className="ladder-at">
                  <Icon name="spark" size={14} /> {step.at}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <h2 className="den-title">Friends</h2>
        <ul className="den-grid">
          {CREATURES.map((creature) => {
            const growth = growthOf(save, creature.id);
            const stage = STAGES.find((candidate) => candidate.creature === creature.id);
            return (
              <li key={creature.id} className={growth > 0 ? 'den-card' : 'den-card waiting'}>
                {growth > 0 ? (
                  <button type="button" className="poke" onClick={() => poke(creature.id)} aria-label={`Tickle ${creature.name}`}>
                    <span className={poked?.id === creature.id ? 'wiggle' : undefined} key={poked?.id === creature.id ? poked.n : 0}>
                      <Gridling creature={creature} growth={growth as 1 | 2 | 3} size={104} />
                    </span>
                  </button>
                ) : (
                  <Gridling creature={creature} shadow size={104} />
                )}
                <strong>{growth > 0 ? creature.name : '???'}</strong>
                {growth > 0 ? (
                  <>
                    <span className="den-likes">{creature.likes}</span>
                    {stage && <Stars earned={growth} />}
                  </>
                ) : (
                  <span className="den-likes">{stage ? `Hatches at ${stage.name}` : `Comes at ${creature.bonusAt} sparks`}</span>
                )}
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
