/** The child's Gridling's level and how full its brain bar is: sparks are its brain food. */
import { petLevel } from '../../shared/progress';
import { Icon } from './Icon';

/** `compact` is one line for the round's header; `label={false}` leaves the level's name out (the reward says it itself). */
export function PetBar({ sparks, compact = false, label = true }: { sparks: number; compact?: boolean; label?: boolean }) {
  const level = petLevel(sparks);
  const left = level.next === null ? 0 : level.next - sparks;
  return (
    <div className={compact ? 'petbar compact' : 'petbar'}>
      {label && (
        <span className="petbar-level">
          Level {level.level}
          {!compact && <> · {level.title}</>}
        </span>
      )}
      <span
        className="petbar-track"
        role="progressbar"
        aria-label="Brain power"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(level.progress * 100)}
      >
        <span className="petbar-fill" style={{ width: `${Math.round(level.progress * 100)}%` }} />
      </span>
      {!compact && (
        <span className="petbar-next">
          <Icon name="spark" size={16} /> {level.next === null ? 'Top level!' : `${left} more ${left === 1 ? 'spark' : 'sparks'} to grow`}
        </span>
      )}
    </div>
  );
}
