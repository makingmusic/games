/**
 * The picture that goes with one way of seeing a sum (a HelpView): dots,
 * hops on a number line, sticks of ten, base-ten blocks, a place chart or
 * a column to add. Some views are words only and draw nothing.
 */
import type { HelpView } from '../../shared/numeric';
import { digitsOf } from '../../shared/place';
import { Dots } from './Boxes';

const UNIT = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];
const ONE_UNIT = ['one', 'ten', 'hundred', 'thousand', 'ten thousand'];
/** "1 ten", "3 tens". */
const units = (count: number, zeros: number) => `${count} ${(count === 1 ? ONE_UNIT : UNIT)[zeros] ?? 'ones'}`;

function NumberLine({ step, times }: { step: number; times: number }) {
  const width = 320;
  const left = 16;
  const span = width - 2 * left;
  const x = (k: number) => left + (span * k) / times;
  const hop = span / times;
  return (
    <svg className="numberline" viewBox={`0 0 ${width} 86`} role="img" aria-label={`A number line with ${times} hops of ${step}`}>
      <line x1={left - 8} y1="56" x2={width - left + 8} y2="56" className="line-axis" />
      {Array.from({ length: times }, (_, k) => (
        <path key={k} d={`M${x(k)} 56 Q${x(k) + hop / 2} ${56 - Math.min(44, hop * 0.9)} ${x(k + 1)} 56`} className="line-hop" />
      ))}
      {Array.from({ length: times + 1 }, (_, k) => (
        <g key={k}>
          <line x1={x(k)} y1="50" x2={x(k)} y2="62" className="line-tick" />
          <text x={x(k)} y="80" textAnchor="middle" className={k === times ? 'line-label goal' : 'line-label'}>
            {k === times ? '?' : step * k}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Sticks of ten (zeros 1) or squares of a hundred (zeros 2), in rows. */
function Rods({ rows, perRow, zeros }: { rows: number; perRow: number; zeros: number }) {
  const square = zeros === 2;
  const w = square ? 22 : 34;
  const h = square ? 22 : 9;
  const gap = 5;
  const width = perRow * (w + gap) + gap;
  const height = rows * (h + gap) + gap;
  const shapes = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < perRow; col++) {
      const x = gap + col * (w + gap);
      const y = gap + row * (h + gap);
      shapes.push(
        <g key={`${row}-${col}`}>
          <rect x={x} y={y} width={w} height={h} rx="2.5" className="rod" />
          {square ? (
            <path d={`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`} className="rod-mark" />
          ) : (
            <path d={`M${x + w / 2} ${y}V${y + h}`} className="rod-mark" />
          )}
        </g>,
      );
    }
  }
  return (
    <svg
      className="rods"
      viewBox={`0 0 ${width} ${height}`}
      style={{ maxWidth: width * 2 }}
      role="img"
      aria-label={`${rows} rows of ${perRow} ${square ? 'squares of a hundred' : 'sticks of ten'}`}
    >
      {shapes}
    </svg>
  );
}

/** Base-ten blocks for a number up to 999: squares of 100, sticks of 10, single ones. */
function Blocks({ n }: { n: number }) {
  const digits = digitsOf(n);
  const [h, t, o] = [digits[digits.length - 3] ?? 0, digits[digits.length - 2] ?? 0, digits[digits.length - 1] ?? 0];
  const shapes = [];
  let x = 4;
  for (let i = 0; i < h; i++) {
    shapes.push(
      <g key={`h${i}`}>
        <rect x={x} y="4" width="30" height="30" rx="3" className="rod" />
        <path d={`M${x + 10} 4V34M${x + 20} 4V34M${x} 14H${x + 30}M${x} 24H${x + 30}`} className="rod-mark" />
      </g>,
    );
    x += 34;
  }
  x += h > 0 ? 8 : 0;
  for (let i = 0; i < t; i++) {
    shapes.push(
      <g key={`t${i}`}>
        <rect x={x} y="4" width="8" height="30" rx="2.5" className="rod tens" />
        <path d={`M${x} 14H${x + 8}M${x} 24H${x + 8}`} className="rod-mark" />
      </g>,
    );
    x += 12;
  }
  x += t > 0 ? 8 : 0;
  for (let i = 0; i < o; i++) {
    shapes.push(<rect key={`o${i}`} x={x + (i % 5) * 10} y={i < 5 ? 14 : 26} width="7" height="7" rx="2" className="rod ones" />);
  }
  x += o > 0 ? Math.min(o, 5) * 10 : 0;
  return (
    <svg className="blocks" viewBox={`0 0 ${Math.max(x + 4, 60)} 38`} style={{ maxWidth: Math.max(x + 4, 60) * 1.5 }} role="img" aria-label={`${h} hundreds, ${t} tens and ${o} ones`}>
      {shapes}
    </svg>
  );
}

export function PlaceChart({ n }: { n: number }) {
  const digits = digitsOf(n);
  const names = ['thousands', 'hundreds', 'tens', 'ones'].slice(4 - digits.length);
  return (
    <table className="chart">
      <thead>
        <tr>
          {names.map((name) => (
            <th key={name}>{name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {digits.map((digit, i) => (
            <td key={names[i]}>{digit}</td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

export function HelpPicture({ view }: { view: HelpView }) {
  switch (view.kind) {
    case 'rows':
      return (
        <div className="help-card">
          <Dots rows={view.rows} cols={view.cols} />
        </div>
      );
    case 'split5':
      return (
        <div className="help-card">
          <Dots rows={view.rows} cols={view.cols} splitAt={5} gapAt={5} />
        </div>
      );
    case 'jumps':
      return (
        <div className="help-card">
          <NumberLine step={view.step} times={view.times} />
        </div>
      );
    case 'units':
      return (
        <div className="help-card">
          <p>
            {units(view.c, view.zeros)} × {view.r} = <b>?</b> {UNIT[view.zeros]}
          </p>
        </div>
      );
    case 'rods':
      return (
        <div className="help-card">
          <Rods rows={view.rows} perRow={view.perRow} zeros={view.zeros} />
        </div>
      );
    case 'repeat':
      return (
        <div className="help-card">
          <p>
            {Array.from({ length: view.times }, () => view.value).join(' + ')} = <b>?</b>
          </p>
        </div>
      );
    case 'chart':
      return <PlaceChart n={view.n} />;
    case 'blocks':
      return (
        <div className="help-card">
          <Blocks n={view.n} />
        </div>
      );
    case 'stack':
      return (
        <div className="help-card">
          <div className="stack" role="img" aria-label={`${view.values.join(' plus ')}, lined up to add`}>
            {view.values.map((value, i) => (
              <span key={i}>
                {i === view.values.length - 1 ? '+ ' : ''}
                {value}
              </span>
            ))}
            <span className="stack-total">?</span>
          </div>
        </div>
      );
    case 'shift':
    case 'running':
      return null;
  }
}
