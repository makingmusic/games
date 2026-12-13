/**
 * The end of a round: stars, sparks feeding the child's Gridling (and a
 * level-up when the bar fills), and the stage's egg to tap open.
 */
import { useEffect, useState } from 'react';
import { creatureById, type Creature } from '../../shared/creatures';
import { landById, stageById } from '../../shared/curriculum';
import { petLevel, type Reward as RewardData } from '../../shared/progress';
import { Gridling, HatchEgg } from '../components/Gridling';
import { Icon } from '../components/Icon';
import { PetBar } from '../components/PetBar';
import { play } from '../sound';

interface Props {
  stageId: string;
  practice: boolean;
  reward: RewardData;
  /** The child's own Gridling. */
  pet: Creature;
  onNext: (() => void) | null;
  onAgain(): void;
  onTrail(): void;
}

const HEADLINE = ['', 'You did it!', 'Great job!', 'Amazing!'];
const TAPS_TO_HATCH = 3;

export function Reward({ stageId, practice, reward, pet, onNext, onAgain, onTrail }: Props) {
  const stage = stageById(stageId);
  const friendId = reward.hatched ?? reward.grew ?? stage?.creature ?? null;
  const friend = friendId ? creatureById(friendId) : undefined;
  const hatching = reward.hatched !== null;
  const [taps, setTaps] = useState(0);
  const open = !hatching || taps >= TAPS_TO_HATCH;
  const { stars } = reward.summary;
  const level = petLevel(reward.sparksNow);

  useEffect(() => {
    play(reward.leveledUp ? 'level' : 'star');
  }, [reward.leveledUp]);

  const growth = Math.max(1, reward.starsNow) as 1 | 2 | 3;
  const hue = stage ? landById(stage.land).hue : 150;

  return (
    <div className="reward">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${6 + i * 6.5}%`, animationDelay: `${(i % 5) * 0.18}s`, background: `hsl(${(i * 47) % 360} 85% 60%)` }} />
        ))}
      </div>
      <h1>{practice ? 'Yum! All fed!' : HEADLINE[stars]}</h1>
      {!practice && (
        <div className="reward-stars" role="img" aria-label={`${stars} of 3 stars`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= stars ? 'big-star on' : 'big-star'} style={{ animationDelay: `${n * 0.25}s` }}>
              <Icon name="star" size={56} />
            </span>
          ))}
        </div>
      )}

      {/* The sparks feed the child's own Gridling. */}
      <div className={reward.leveledUp ? 'reward-pet leveled' : 'reward-pet'}>
        <div className={reward.leveledUp ? 'pop' : undefined}>
          <Gridling creature={pet} smart={level.level} mood="happy" size={reward.leveledUp ? 132 : 96} />
        </div>
        <div className="reward-pet-side">
          <p className="reward-sparks">
            <Icon name="spark" size={24} /> +{reward.summary.sparks} sparks for {pet.name}
          </p>
          {reward.leveledUp ? (
            <p className="level-up">
              <b>{pet.name} grew!</b> Level {level.level}: {level.title}
              {level.gift && <> · New: {level.gift}!</>}
            </p>
          ) : (
            <p className="reward-tip">Yum, brain food!</p>
          )}
          <PetBar sparks={reward.sparksNow} label={!reward.leveledUp} />
        </div>
      </div>

      {friend && !practice && (
        <div className="reward-creature">
          {open ? (
            <div className="pop">
              <Gridling creature={friend} growth={growth} size={120} />
            </div>
          ) : (
            <>
              <p className="reward-line">A new friend! Tap the egg!</p>
              <HatchEgg
                hue={hue}
                size={132}
                taps={taps}
                label="Tap the egg to crack it"
                onTap={() => {
                  const next = taps + 1;
                  play(next >= TAPS_TO_HATCH ? 'hatch' : 'crack');
                  setTaps(next);
                }}
              />
            </>
          )}
          {open && (
            <p className="reward-line">
              {reward.hatched && (
                <>
                  <strong>{friend.name}</strong> hatched! {friend.likes}
                </>
              )}
              {reward.grew && (
                <>
                  Your friend <strong>{friend.name}</strong> grew{growth === 3 ? ' and got a crown' : ''}!
                </>
              )}
              {!reward.hatched && !reward.grew && growth < 3 && (
                <>
                  Get more stars to help your friend <strong>{friend.name}</strong> grow.
                </>
              )}
              {!reward.hatched && !reward.grew && growth === 3 && (
                <>
                  <strong>{friend.name}</strong> is proud of you.
                </>
              )}
            </p>
          )}
          {open && reward.hatched && stars < 3 && <p className="reward-tip">Play this stage again for more stars, and {friend.name} will grow too.</p>}
        </div>
      )}

      {reward.bonus.map((id) => {
        const bonus = creatureById(id);
        return bonus ? (
          <div className="reward-bonus" key={id}>
            <Gridling creature={bonus} growth={2} size={84} />
            <p>
              A bonus friend! <strong>{bonus.name}</strong> came for your sparks.
            </p>
          </div>
        ) : null;
      })}

      <div className="reward-buttons">
        {onNext && (
          <button type="button" className="btn primary" onClick={onNext}>
            Next stage <Icon name="next" />
          </button>
        )}
        <button type="button" className={onNext ? 'btn' : 'btn primary'} onClick={onAgain}>
          Play again
        </button>
        <button type="button" className="btn" onClick={onTrail}>
          Back to the trail
        </button>
      </div>
    </div>
  );
}
