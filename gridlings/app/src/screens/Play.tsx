/**
 * One round: the lesson card the first time, then the questions, then the
 * reward. The round's rules live in shared/round.ts.
 */
import { useCallback, useState } from 'react';
import { creatureById, STARTERS } from '../../shared/creatures';
import { PRACTICE_ID, PRACTICE_QUESTIONS, ROUND_QUESTIONS, STAGES, stageById } from '../../shared/curriculum';
import { areaModel } from '../../shared/place';
import { buddyOf, isOpen, petLevel, practiceSpec, startTier, type Reward as RewardData, type Save } from '../../shared/progress';
import { finishQuestion, roundOver, roundTotal, startRound, STREAK_BONUS_FROM, type Round } from '../../shared/round';
import { Boxes } from '../components/Boxes';
import { Gridling } from '../components/Gridling';
import { Icon } from '../components/Icon';
import { PetBar } from '../components/PetBar';
import { play } from '../sound';
import { hush } from '../speech';
import { NumberQuestion, type Outcome } from './NumberQuestion';
import { PuzzleQuestion } from './PuzzleQuestion';
import { Reward } from './Reward';

interface Props {
  stageId: string;
  save: Save;
  /** Add the finished round to the save; returns what it earned. */
  commit(round: Round): RewardData;
  onLessonSeen(stageId: string): void;
  onExit(): void;
  onPlay(stageId: string): void;
}

function newSeed(): number {
  return (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
}

function begin(stageId: string, save: Save): Round {
  const stage = stageById(stageId);
  return startRound({
    stageId,
    spec: stage ? stage.spec : practiceSpec(save),
    seed: newSeed(),
    questions: stage ? ROUND_QUESTIONS : PRACTICE_QUESTIONS,
    tier: stage ? startTier(save, stage.id) : 1,
    factMisses: save.facts,
  });
}

const sparksIn = (round: Round) => round.results.reduce((sum, result) => sum + result.sparks, 0);

export function Play({ stageId, save, commit, onLessonSeen, onExit, onPlay }: Props) {
  const stage = stageById(stageId);
  const practice = stageId === PRACTICE_ID;
  const [round, setRound] = useState(() => begin(stageId, save));
  // The round as it will be once the child taps Next: known the moment an answer is right, so the sparks show at once.
  const [ahead, setAhead] = useState<Round | null>(null);
  const [lesson, setLesson] = useState(() => stage !== undefined && !save.lessons.includes(stage.id));
  const [reward, setReward] = useState<RewardData | null>(null);
  // Sparks in the save when the round began: the save itself grows when the round is committed.
  const [sparksAtStart, setSparksAtStart] = useState(save.sparks);

  const buddy = creatureById(buddyOf(save)) ?? STARTERS[0]!;

  const closeLesson = () => {
    if (stage) onLessonSeen(stage.id);
    setLesson(false);
    play('open');
  };

  const solved = useCallback(
    (outcome: Outcome) => {
      setAhead(finishQuestion(round, outcome));
    },
    [round],
  );

  const done = (outcome: Outcome) => {
    hush();
    const next = ahead ?? finishQuestion(round, outcome);
    setAhead(null);
    setRound(next);
    if (roundOver(next)) setReward(commit(next));
  };

  const again = () => {
    setReward(null);
    setAhead(null);
    setSparksAtStart(save.sparks);
    setRound(begin(stageId, save));
  };

  if (reward) {
    const after = stage ? STAGES[STAGES.indexOf(stage) + 1] : undefined;
    // `save` already holds this round, so the next stage is open by now.
    const next = after && isOpen(save, after.id) ? () => onPlay(after.id) : null;
    return <Reward stageId={stageId} practice={practice} reward={reward} pet={buddy} onNext={next} onAgain={again} onTrail={onExit} />;
  }

  const shown = ahead ?? round;
  const total = roundTotal(shown);
  const asked = round.results.length;
  const problem = round.current;
  const title = stage ? stage.name : 'Feeding time';
  const example = stage?.lessonExample ? areaModel(stage.lessonExample[0], stage.lessonExample[1]) : null;
  const sparksNow = sparksAtStart + sparksIn(shown);
  const level = petLevel(sparksNow).level;
  const lastResult = ahead ? ahead.results[ahead.results.length - 1] : undefined;

  return (
    <div className="play">
      <header className="play-top">
        <button type="button" className="round-btn" onClick={onExit} aria-label="Back to the trail">
          <Icon name="close" />
        </button>
        <div className="play-progress">
          <div className="pips" role="img" aria-label={`Question ${Math.min(asked + 1, total)} of ${total}`}>
            {Array.from({ length: total }, (_, i) => {
              const result = shown.results[i];
              const state = result ? (result.clean ? 'clean' : 'tried') : i === asked ? 'now' : 'todo';
              return <span key={i} className={`pip ${state}${i >= round.base ? ' second' : ''}`} />;
            })}
          </div>
          <div className="brain">
            <PetBar sparks={sparksNow} compact />
            {lastResult && (
              // A new key for every answer replays the pop.
              <span className="spark-pop" key={ahead!.results.length} role="status">
                <Icon name="spark" size={18} /> +{lastResult.sparks}
                {lastResult.clean && ahead!.streak >= STREAK_BONUS_FROM && <b> · {ahead!.streak} in a row!</b>}
              </span>
            )}
          </div>
        </div>
        {stage && (
          <button type="button" className="round-btn" onClick={() => setLesson(true)} aria-label="Show me how">
            ?
          </button>
        )}
      </header>

      {problem && problem.kind === 'puzzle' && (
        <PuzzleQuestion key={`${round.seed}-${asked}`} problem={problem} buddy={buddy} level={level} onSolved={solved} onDone={done} />
      )}
      {problem && problem.kind !== 'puzzle' && (
        <NumberQuestion key={`${round.seed}-${asked}`} problem={problem} buddy={buddy} level={level} onSolved={solved} onDone={done} />
      )}

      {lesson && stage && (
        <div className="sheet-back">
          <div className="sheet" role="dialog" aria-modal="true" aria-label={`How to play ${title}`}>
            <div className="sheet-head">
              <Gridling creature={buddy} smart={level} size={64} />
              <h2>{title}</h2>
            </div>
            {stage.lesson.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {example && (
              <div className="sheet-example">
                <Boxes model={example} values={example.cells.map((cell) => cell.product)} active={-1} entry="" />
                <p className="sheet-sum">
                  {example.cells.map((cell) => cell.product).join(' + ')} = {example.total}
                </p>
              </div>
            )}
            <button type="button" className="btn primary" onClick={closeLesson} autoFocus>
              Let&apos;s go!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
