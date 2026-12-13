/**
 * The game's own number pad, so the system keyboard never covers a
 * question. Big keys for small fingers. In a tile puzzle the digit keys are
 * replaced by the tiles.
 */
import { Icon } from './Icon';

export interface PadTile {
  digit: number;
  used: boolean;
}

interface Props {
  onDigit(digit: number): void;
  onErase(): void;
  onCheck(): void;
  /** The question is answered: the check key becomes Next and the rest rests. */
  solved: boolean;
  /** Tile puzzles: the tiles to place instead of the ten digits. */
  tiles?: PadTile[];
  onTile?(index: number): void;
}

/** A tap must not move keyboard focus onto a key, or Enter would press that key again instead of Check. */
function keepFocus(event: React.MouseEvent): void {
  event.preventDefault();
}

export function Keypad({ onDigit, onErase, onCheck, solved, tiles, onTile }: Props) {
  const check = (
    <button type="button" onMouseDown={keepFocus} className={solved ? 'key key-check next' : 'key key-check'} onClick={onCheck} aria-label={solved ? 'Next' : 'Check my answer'}>
      <Icon name={solved ? 'next' : 'check'} size={30} />
      <span>{solved ? 'Next' : 'Check'}</span>
    </button>
  );
  const erase = (
    <button type="button" onMouseDown={keepFocus} className="key key-erase" onClick={onErase} disabled={solved} aria-label="Rub out">
      <Icon name="erase" size={30} />
    </button>
  );
  if (tiles) {
    return (
      <div className="keypad tiles-pad">
        <div className="tile-tray" role="group" aria-label="Digit tiles">
          {tiles.map((tile, index) => (
            <button
              type="button"
              onMouseDown={keepFocus}
              // Tiles never move in the tray, so the index is a stable key.
              key={index}
              className={tile.used ? 'key tile used' : 'key tile'}
              onClick={() => onTile?.(index)}
              disabled={solved || tile.used}
              aria-label={tile.used ? `Tile ${tile.digit}, placed` : `Tile ${tile.digit}`}
            >
              {tile.digit}
            </button>
          ))}
        </div>
        <div className="pad-row">
          {erase}
          {check}
        </div>
      </div>
    );
  }
  return (
    <div className="keypad" role="group" aria-label="Number pad">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
        <button type="button" onMouseDown={keepFocus} key={digit} className="key" onClick={() => onDigit(digit)} disabled={solved}>
          {digit}
        </button>
      ))}
      {erase}
      <button type="button" onMouseDown={keepFocus} className="key" onClick={() => onDigit(0)} disabled={solved}>
        0
      </button>
      {check}
    </div>
  );
}
