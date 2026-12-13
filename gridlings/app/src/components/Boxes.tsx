/**
 * The area model: a grid of boxes, one for each pair of parts. Dots shows
 * the same thing as real dots for small numbers.
 */
import { Fragment } from 'react';
import type { AreaModel } from '../../shared/place';

interface BoxesProps {
  model: AreaModel;
  /** The value in each box, null while empty. */
  values: (number | null)[];
  /** The box being typed into, or -1. */
  active: number;
  /** What has been typed into the active box. */
  entry: string;
  /** Goes up with every wrong try. */
  wrongCount?: number;
  /** The last try at the active box was wrong: wobble it. */
  wobble?: boolean;
}

/** Hundreds columns are a little wider than tens, tens than ones: a hint at their size. */
function weight(part: number): number {
  return part >= 100 ? 1.35 : part >= 10 ? 1.15 : 1;
}

export function Boxes({ model, values, active, entry, wrongCount = 0, wobble = false }: BoxesProps) {
  const columns = `auto ${model.cols.map((part) => `${weight(part)}fr`).join(' ')}`;
  return (
    <div className={`boxes rows-${model.rows.length}`} style={{ gridTemplateColumns: columns }} role="group" aria-label={`Boxes for ${model.a} times ${model.b}`}>
      <div className="boxes-corner" aria-hidden="true">
        ×
      </div>
      {model.cols.map((part) => (
        <div className="boxes-head" key={part}>
          {part}
        </div>
      ))}
      {model.rows.map((rowPart, row) => (
        <Fragment key={rowPart}>
          <div className="boxes-side">{rowPart}</div>
          {model.cols.map((colPart, col) => {
            const index = row * model.cols.length + col;
            const value = values[index];
            const isActive = index === active;
            const state = value !== null && value !== undefined ? 'done' : isActive ? 'active' : 'waiting';
            return (
              <div
                className={`box ${state}`}
                // A new key on a wrong try restarts the wobble animation.
                key={isActive ? `${colPart}-${wrongCount}` : colPart}
                aria-label={`${colPart} times ${rowPart}: ${value ?? (isActive && entry ? entry : 'empty')}`}
              >
                <span className="box-sum" aria-hidden="true">
                  {colPart} × {rowPart}
                </span>
                <span className={isActive && wobble ? 'box-value wobble' : 'box-value'}>
                  {value ?? (isActive ? entry || '?' : '')}
                </span>
              </div>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}

interface DotsProps {
  rows: number;
  cols: number;
  /** Columns from this index on are drawn in another colour (the ones part, or the rest after 5). */
  splitAt?: number;
  /** Leave a gap after every this many columns (10 unless given). */
  gapAt?: number;
}

/** `rows` rows of `cols` dots, with a gap after every ten columns. */
export function Dots({ rows, cols, splitAt, gapAt = 10 }: DotsProps) {
  const step = 10;
  const gap = 6;
  const x = (col: number) => 6 + col * step + Math.floor(col / gapAt) * gap;
  const width = x(cols - 1) + 6;
  const height = rows * step + 2;
  const dots = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      dots.push(<circle key={`${row}-${col}`} cx={x(col)} cy={6 + row * step} r="3.6" className={splitAt !== undefined && col >= splitAt ? 'dot ones' : 'dot'} />);
    }
  }
  return (
    <svg className="dots" viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: Math.max(60, width * 1.9) }} role="img" aria-label={`${rows} rows of ${cols} dots`}>
      {dots}
    </svg>
  );
}
