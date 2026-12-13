/**
 * "Read to me": the browser's own voice reads the buddy's words. Only on a
 * tap, never by itself. Absent where the browser has no speech.
 */
export function canSpeak(): boolean {
  return typeof globalThis.speechSynthesis !== 'undefined' && typeof globalThis.SpeechSynthesisUtterance !== 'undefined';
}

/** Say "times" and "blank" the way a person would read them. */
export function spoken(text: string): string {
  return text.replace(/×/g, ' times ').replace(/_/g, ' blank ').replace(/=/g, ' equals ').replace(/\s+/g, ' ').trim();
}

export function speak(text: string): void {
  if (!canSpeak()) return;
  try {
    globalThis.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spoken(text));
    utterance.lang = 'en-GB';
    utterance.rate = 0.9;
    utterance.pitch = 1.1;
    globalThis.speechSynthesis.speak(utterance);
  } catch {
    /* reading aloud is optional */
  }
}

export function hush(): void {
  try {
    if (canSpeak()) globalThis.speechSynthesis.cancel();
  } catch {
    /* nothing to do */
  }
}
