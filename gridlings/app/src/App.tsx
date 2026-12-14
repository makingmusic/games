/**
 * Gridlings: the whole app. A child with no Gridling yet gets the intro
 * (pick an egg, hatch it, hear the point of the game). After that, four
 * screens chosen by the address's hash, so the browser's Back button works:
 * #/ (trail), #/play/<stage>, #/den, #/grownups. SiteHome also provides a
 * direct All games link when browser navigation is unavailable.
 */
import { useRef, useState, useSyncExternalStore } from 'react';
import { PRACTICE_ID, stageById } from '../shared/curriculum';
import { applyRound, emptySave, isOpen, type Reward, type Save } from '../shared/progress';
import type { Round } from '../shared/round';
import { Den } from './screens/Den';
import { GrownUps } from './screens/GrownUps';
import { Intro } from './screens/Intro';
import { Play } from './screens/Play';
import { Trail } from './screens/Trail';
import { play } from './sound';
import { hush } from './speech';
import { forgetSave, loadSave, storeSave } from './storage';

function subscribeHash(listener: () => void): () => void {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function readHash(): string {
  return window.location.hash.replace(/^#/, '') || '/';
}

function go(path: string): void {
  hush();
  window.location.hash = path;
}

export function App() {
  const route = useSyncExternalStore(subscribeHash, readHash, readHash);
  const [save, setSave] = useState(loadSave);
  const latest = useRef(save);
  // Each visit to a play address is a fresh round, also for "play again" from the trail.
  const [visit, setVisit] = useState(0);

  const update = (next: Save) => {
    latest.current = next;
    setSave(next);
    storeSave(next);
  };

  const commit = (round: Round): Reward => {
    const { save: next, reward } = applyRound(latest.current, round);
    update(next);
    return reward;
  };

  const openStage = (stageId: string) => {
    play('open');
    setVisit((n) => n + 1);
    go(`/play/${stageId}`);
  };

  // First of all: choose an egg, hatch it, and hear what the game is for.
  if (save.pet === null) {
    return (
      <Intro
        onDone={(pet) => {
          update({ ...latest.current, pet });
          go('/');
        }}
      />
    );
  }

  const playMatch = /^\/play\/([a-z0-9-]+)$/.exec(route);
  if (playMatch) {
    const stageId = playMatch[1]!;
    const allowed = stageId === PRACTICE_ID || (stageById(stageId) !== undefined && isOpen(save, stageId));
    if (allowed) {
      return (
        <Play
          key={`${stageId}:${visit}`}
          stageId={stageId}
          save={save}
          commit={commit}
          onLessonSeen={(id) => {
            if (!latest.current.lessons.includes(id)) update({ ...latest.current, lessons: [...latest.current.lessons, id] });
          }}
          onExit={() => go('/')}
          onPlay={openStage}
        />
      );
    }
  }
  if (route === '/den') return <Den save={save} onBack={() => go('/')} />;
  if (route === '/grownups') {
    return (
      <GrownUps
        save={save}
        onBack={() => go('/')}
        onOpenAll={(openAll) => update({ ...latest.current, openAll })}
        onReset={() => {
          forgetSave();
          update(emptySave(Date.now()));
          go('/');
        }}
      />
    );
  }
  return <Trail save={save} onPlay={openStage} onPractice={() => openStage(PRACTICE_ID)} onDen={() => go('/den')} onGrownUps={() => go('/grownups')} />;
}
