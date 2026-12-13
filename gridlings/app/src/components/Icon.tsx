/** Small line icons, drawn here so the game ships no icon files or fonts. */
export type IconName = 'star' | 'lock' | 'lamp' | 'speaker' | 'mute' | 'back' | 'erase' | 'check' | 'next' | 'spark' | 'close';

const PATHS: Record<IconName, string> = {
  star: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z',
  lock: 'M7 10V7a5 5 0 0110 0v3h1.5a1.5 1.5 0 011.5 1.5v8a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 19.5v-8A1.5 1.5 0 015.5 10zm2.5 0h5V7a2.5 2.5 0 00-5 0z',
  lamp: 'M12 2a7 7 0 00-4 12.7V17a1 1 0 001 1h6a1 1 0 001-1v-2.3A7 7 0 0012 2zM9.5 20h5v1a1 1 0 01-1 1h-3a1 1 0 01-1-1z',
  speaker: 'M4 9h3.5L12 5v14l-4.5-4H4zm11.5-.5a5 5 0 010 7l-1.4-1.4a3 3 0 000-4.2zm2.8-2.8a9 9 0 010 12.6l-1.4-1.4a7 7 0 000-9.8z',
  mute: 'M4 9h3.5L12 5v14l-4.5-4H4zm10.6.4l2 2 2-2 1.4 1.4-2 2 2 2-1.4 1.4-2-2-2 2-1.4-1.4 2-2-2-2z',
  back: 'M14.5 4.5L7 12l7.5 7.5 1.9-1.9L10.8 12l5.6-5.6z',
  erase: 'M8.5 5H20a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0120 19H8.5L2.5 12zm2.9 3.6L10 10l2 2-2 2 1.4 1.4 2-2 2 2 1.4-1.4-2-2 2-2-1.4-1.4-2 2z',
  check: 'M9.5 16.2L5 11.7l-2 2 6.5 6.5L21.5 8.2l-2-2z',
  next: 'M9.5 4.5L17 12l-7.5 7.5-1.9-1.9 5.6-5.6-5.6-5.6z',
  spark: 'M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  close: 'M6.4 4.5L12 10.1l5.6-5.6 1.9 1.9L13.9 12l5.6 5.6-1.9 1.9L12 13.9l-5.6 5.6-1.9-1.9L10.1 12 4.5 6.4z',
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d={PATHS[name]} fill="currentColor" />
    </svg>
  );
}

/** Up to three stars, the earned ones filled. */
export function Stars({ earned, size = 18, label = true }: { earned: number; size?: number; label?: boolean }) {
  return (
    <span className="stars" role={label ? 'img' : undefined} aria-label={label ? `${earned} of 3 stars` : undefined} aria-hidden={label ? undefined : true}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= earned ? 'star on' : 'star'}>
          <Icon name="star" size={size} />
        </span>
      ))}
    </span>
  );
}
