/**
 * The save in this browser's localStorage. Every failure is silent: with
 * storage switched off the game still plays, it just forgets on reload.
 */
import { BROKEN_KEY, SAVE_KEY, parseSave, serializeSave, type Save } from '../shared/progress';

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadSave(): Save {
  const store = storage();
  let raw: string | null = null;
  try {
    raw = store?.getItem(SAVE_KEY) ?? null;
  } catch {
    raw = null;
  }
  const { save, broken } = parseSave(raw, Date.now());
  if (broken && raw !== null) {
    // Keep the unreadable text aside so a grown-up could rescue it.
    try {
      store?.setItem(BROKEN_KEY, raw);
    } catch {
      /* nothing to do */
    }
  }
  return save;
}

/** Returns false when the browser refused (the game goes on for this visit). */
export function storeSave(save: Save): boolean {
  try {
    const store = storage();
    if (!store) return false;
    store.setItem(SAVE_KEY, serializeSave(save));
    return true;
  } catch {
    return false;
  }
}

export function forgetSave(): void {
  try {
    storage()?.removeItem(SAVE_KEY);
  } catch {
    /* nothing to do */
  }
}
