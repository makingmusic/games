/** For the grown-up: how each skill is going, and the few switches there are. */
import { useState } from 'react';
import { STAGES } from '../../shared/curriculum';
import { starsOf, totalStars, type Save } from '../../shared/progress';
import { Icon, Stars } from '../components/Icon';
import { setSound, useSoundOn } from '../sound';
import { VERSION } from '../version';

interface Props {
  save: Save;
  onBack(): void;
  onOpenAll(open: boolean): void;
  onReset(): void;
}

export function GrownUps({ save, onBack, onOpenAll, onReset }: Props) {
  const sound = useSoundOn();
  const [confirming, setConfirming] = useState(false);
  const facts = Object.entries(save.facts)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 8);
  const asked = Object.values(save.skills).reduce((sum, skill) => sum + skill.asked, 0);

  return (
    <div className="page">
      <header className="top-bar">
        <button type="button" className="round-btn" onClick={onBack} aria-label="Back to the trail">
          <Icon name="back" />
        </button>
        <h1>Grown-ups</h1>
      </header>
      <main className="grownups">
        <p>
          {totalStars(save)} of {STAGES.length * 3} stars, {save.sparks} sparks, {asked} questions answered. Everything is kept in this browser only; nothing is sent anywhere.
        </p>

        <h2>Skills</h2>
        <p className="note">"Right first time" is a moving average that leans on the latest questions. A boxes question allows one slip.</p>
        <div className="table-wrap">
          <table className="skills">
            <thead>
              <tr>
                <th scope="col">Stage</th>
                <th scope="col">Stars</th>
                <th scope="col">Questions</th>
                <th scope="col">Right first time</th>
              </tr>
            </thead>
            <tbody>
              {STAGES.map((stage, i) => {
                const skill = save.skills[stage.id];
                return (
                  <tr key={stage.id}>
                    <th scope="row">
                      {i + 1}. {stage.name}
                      <small>{stage.goal}</small>
                    </th>
                    <td>
                      <Stars earned={starsOf(save, stage.id)} size={16} />
                    </td>
                    <td>{skill?.asked ?? 0}</td>
                    <td>{skill && skill.asked > 0 ? `${Math.round(skill.rate * 100)}%` : '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h2>Times-table facts to practise</h2>
        {facts.length === 0 ? (
          <p className="note">No missed facts on record.</p>
        ) : (
          <p className="facts">
            {facts.map(([fact, misses]) => (
              <span key={fact} className="fact">
                {fact.replace('x', ' × ')} <small>missed {misses}</small>
              </span>
            ))}
          </p>
        )}

        <h2>Switches</h2>
        <div className="switches">
          <label className="switch">
            <input type="checkbox" checked={sound} onChange={(event) => setSound(event.target.checked)} />
            Sound
          </label>
          <label className="switch">
            <input type="checkbox" checked={save.openAll} onChange={(event) => onOpenAll(event.target.checked)} />
            Open every stage (for looking around)
          </label>
        </div>

        <h2>Start again</h2>
        {confirming ? (
          <div className="confirm">
            <p>This forgets every star, spark and Gridling in this browser. It cannot be undone.</p>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                setConfirming(false);
                onReset();
              }}
            >
              Yes, start again
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              Keep everything
            </button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirming(true)}>
            Start again…
          </button>
        )}
        <p className="note version">Gridlings version {VERSION}</p>
      </main>
    </div>
  );
}
