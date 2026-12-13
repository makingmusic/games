/**
 * A Gridling, drawn from its traits. No image files: every shape here is
 * our own. `growth` 1 is a baby, 2 grown, 3 crowned; `shadow` draws the
 * not-yet-hatched outline for the Den.
 */
import { useId } from 'react';
import type { Body, Creature } from '../../shared/creatures';

const BODIES: Record<Body, string> = {
  blob: 'M60 20C92 20 106 46 104 73C102 98 84 108 60 108C36 108 18 98 16 73C14 46 28 20 60 20Z',
  egg: 'M60 16C85 16 99 50 99 75C99 98 82 109 60 109C38 109 21 98 21 75C21 50 35 16 60 16Z',
  box: 'M38 24H82Q100 24 100 42V88Q100 106 82 106H38Q20 106 20 88V42Q20 24 38 24Z',
  drop: 'M60 14C70 36 100 54 100 79C100 98 82 109 60 109C38 109 20 98 20 79C20 54 50 36 60 14Z',
  bean: 'M46 21C72 12 102 32 100 63C98 94 82 109 57 108C31 107 16 91 20 67C22 55 33 51 33 41C33 31 37 24 46 21Z',
  bun: 'M60 32C92 32 110 52 108 77C106 98 86 106 60 106C34 106 14 98 12 77C10 52 28 32 60 32Z',
};

/** Where the top of each body is, for horns and crowns. */
const TOP_Y: Record<Body, number> = { blob: 22, egg: 18, box: 25, drop: 30, bean: 22, bun: 33 };

interface Props {
  creature: Creature;
  growth?: 1 | 2 | 3;
  /**
   * For the child's own Gridling: its level (1 and up). It grows for the
   * first five levels and then collects things to wear: glasses at 3, a
   * thinking cap at 5, a medal at 7, a crown at 9 and sparkles at 10.
   */
  smart?: number;
  /** 'happy' closes the eyes in a smile. */
  mood?: 'happy';
  shadow?: boolean;
  size?: number;
  title?: string;
}

/** How big the child's Gridling is drawn at each level (it is full size from level 5). */
const SMART_SCALE = [0.68, 0.78, 0.87, 0.94, 1];

export function Gridling({ creature, growth = 2, smart, mood, shadow = false, size = 96, title }: Props) {
  const clip = useId();
  const { hue } = creature;
  const fill = `hsl(${hue} 72% 64%)`;
  const dark = `hsl(${hue} 55% 30%)`;
  const deep = `hsl(${hue} 60% 50%)`;
  const light = `hsl(${hue} 85% 84%)`;
  const top = TOP_Y[creature.body];
  const body = BODIES[creature.body];
  const scale = smart !== undefined ? SMART_SCALE[Math.min(Math.max(smart, 1), SMART_SCALE.length) - 1]! : growth === 1 ? 0.78 : 1;
  const level = smart ?? 0;
  const crowned = smart !== undefined ? level >= 9 : growth === 3;
  const capped = level >= 5 && level < 9;
  const ink = '#241c4a';

  if (shadow) {
    return (
      <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={title ?? 'Not hatched yet'}>
        <path d={body} fill="#c9c4dd" stroke="#a49fc0" strokeWidth="4" strokeDasharray="6 7" />
        <text x="60" y="78" textAnchor="middle" fontSize="40" fontWeight="800" fill="#8d87ad">?</text>
      </svg>
    );
  }

  const eyeXs = creature.eyes === 1 ? [60] : creature.eyes === 2 ? [44, 76] : [38, 60, 82];
  const eyeR = creature.eyes === 1 ? 15 : creature.eyes === 2 ? 11 : 8.5;
  const eyeY = creature.body === 'bun' ? 64 : 58;
  const mouthY = eyeY + (creature.eyes === 1 ? 26 : 22);

  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={title ?? creature.name}>
      <g transform={`translate(60 112) scale(${scale}) translate(-60 -112)`}>
        {/* What grows on top goes behind the body. */}
        {creature.top === 'horns' && (
          <g fill={light} stroke={dark} strokeWidth="3.5" strokeLinejoin="round">
            <path d={`M36 ${top + 12}Q28 ${top - 10} 40 ${top - 14}Q42 ${top} 50 ${top + 6}Z`} />
            <path d={`M84 ${top + 12}Q92 ${top - 10} 80 ${top - 14}Q78 ${top} 70 ${top + 6}Z`} />
          </g>
        )}
        {creature.top === 'antennae' && (
          <g stroke={dark} strokeWidth="3.5" strokeLinecap="round" fill={light}>
            <path d={`M48 ${top + 8}Q42 ${top - 8} 36 ${top - 12}`} fill="none" />
            <path d={`M72 ${top + 8}Q78 ${top - 8} 84 ${top - 12}`} fill="none" />
            <circle cx="35" cy={top - 13} r="5.5" />
            <circle cx="85" cy={top - 13} r="5.5" />
          </g>
        )}
        {creature.top === 'ears' && (
          <g fill={fill} stroke={dark} strokeWidth="4">
            <circle cx="32" cy={top + 10} r="12" />
            <circle cx="88" cy={top + 10} r="12" />
            <circle cx="32" cy={top + 10} r="4.5" fill={light} stroke="none" />
            <circle cx="88" cy={top + 10} r="4.5" fill={light} stroke="none" />
          </g>
        )}
        {creature.top === 'tuft' && (
          <g stroke={dark} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d={`M60 ${top + 6}V${top - 12}`} />
            <path d={`M54 ${top + 6}Q48 ${top - 4} 42 ${top - 8}`} />
            <path d={`M66 ${top + 6}Q72 ${top - 4} 78 ${top - 8}`} />
          </g>
        )}
        {creature.top === 'spikes' && (
          <path
            d={`M36 ${top + 12}L42 ${top - 6}L50 ${top + 6}L60 ${top - 12}L70 ${top + 6}L78 ${top - 6}L84 ${top + 12}Z`}
            fill={deep}
            stroke={dark}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}

        {/* Feet. */}
        <ellipse cx="44" cy="108" rx="11" ry="6" fill={deep} stroke={dark} strokeWidth="3.5" />
        <ellipse cx="76" cy="108" rx="11" ry="6" fill={deep} stroke={dark} strokeWidth="3.5" />

        <path d={body} fill={fill} stroke={dark} strokeWidth="4" strokeLinejoin="round" />
        <clipPath id={clip}>
          <path d={body} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <ellipse cx="60" cy="100" rx="30" ry="22" fill={light} opacity="0.75" />
          {creature.pattern === 'spots' && (
            <g fill={deep} opacity="0.7">
              <circle cx="28" cy="78" r="6" />
              <circle cx="92" cy="72" r="7" />
              <circle cx="86" cy="92" r="4.5" />
              <circle cx="34" cy="94" r="4" />
            </g>
          )}
          {creature.pattern === 'stripes' && (
            <g stroke={deep} strokeWidth="6" opacity="0.6" fill="none" strokeLinecap="round">
              <path d="M10 84Q26 78 30 90" />
              <path d="M110 84Q94 78 90 90" />
              <path d="M12 68Q24 64 28 72" />
              <path d="M108 68Q96 64 92 72" />
            </g>
          )}
          {creature.pattern === 'grid' && (
            <g stroke={deep} strokeWidth="3" opacity="0.5">
              <path d="M20 84H44M20 96H44M28 76V104M38 76V104" />
              <path d="M76 84H100M76 96H100M82 76V104M92 76V104" />
            </g>
          )}
        </g>

        {/* Eyes. */}
        {eyeXs.map((x) => (
          <g key={x}>
            <circle cx={x} cy={eyeY} r={eyeR} fill="#fff" stroke={dark} strokeWidth="3" />
            {mood === 'happy' ? (
              <path d={`M${x - eyeR * 0.55} ${eyeY + 1.5}Q${x} ${eyeY - eyeR * 0.75} ${x + eyeR * 0.55} ${eyeY + 1.5}`} fill="none" stroke="#1b1730" strokeWidth="3.5" strokeLinecap="round" />
            ) : (
              <>
                <circle cx={x + 1} cy={eyeY + 1.5} r={eyeR * 0.5} fill="#1b1730" />
                <circle cx={x - eyeR * 0.2} cy={eyeY - eyeR * 0.25} r={eyeR * 0.2} fill="#fff" />
              </>
            )}
          </g>
        ))}

        {/* Clever glasses from level 3. */}
        {level >= 3 && (
          <g fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round">
            {eyeXs.map((x) => (
              <circle key={x} cx={x} cy={eyeY} r={eyeR + 3.5} />
            ))}
            {eyeXs.slice(1).map((x, i) => (
              <path key={x} d={`M${eyeXs[i]! + eyeR + 3.5} ${eyeY}H${x - eyeR - 3.5}`} />
            ))}
            <path d={`M${eyeXs[0]! - eyeR - 3.5} ${eyeY}l-7 -4M${eyeXs[eyeXs.length - 1]! + eyeR + 3.5} ${eyeY}l7 -4`} />
          </g>
        )}

        {/* Mouth. */}
        {creature.mouth === 'smile' && <path d={`M47 ${mouthY}Q60 ${mouthY + 12} 73 ${mouthY}`} fill="none" stroke={dark} strokeWidth="4" strokeLinecap="round" />}
        {creature.mouth === 'o' && <ellipse cx="60" cy={mouthY + 3} rx="6" ry="7" fill="#1b1730" />}
        {creature.mouth === 'grin' && (
          <g>
            <path d={`M44 ${mouthY - 2}Q60 ${mouthY + 18} 76 ${mouthY - 2}Z`} fill="#1b1730" stroke={dark} strokeWidth="3" strokeLinejoin="round" />
            <path d={`M49 ${mouthY - 1}H71V${mouthY + 3}H49Z`} fill="#fff" />
          </g>
        )}
        {creature.mouth === 'fang' && (
          <g>
            <path d={`M47 ${mouthY}Q60 ${mouthY + 12} 73 ${mouthY}`} fill="none" stroke={dark} strokeWidth="4" strokeLinecap="round" />
            <path d={`M51 ${mouthY + 3}L54 ${mouthY + 11}L57 ${mouthY + 5}Z`} fill="#fff" stroke={dark} strokeWidth="1.5" />
            <path d={`M63 ${mouthY + 5}L66 ${mouthY + 11}L69 ${mouthY + 3}Z`} fill="#fff" stroke={dark} strokeWidth="1.5" />
          </g>
        )}
        {creature.mouth === 'tongue' && (
          <g>
            <path d={`M47 ${mouthY}Q60 ${mouthY + 12} 73 ${mouthY}`} fill="none" stroke={dark} strokeWidth="4" strokeLinecap="round" />
            <path d={`M56 ${mouthY + 6}Q60 ${mouthY + 18} 66 ${mouthY + 5}Z`} fill="#ff7aa2" stroke={dark} strokeWidth="2" />
          </g>
        )}

        {/* A gold medal from level 7. */}
        {level >= 7 && (
          <g>
            <path d="M54 84L60 95L66 84" fill="none" stroke="#d6336c" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="60" cy="99" r="7.5" fill="#ffd23f" stroke="#a06a00" strokeWidth="2.5" />
            <circle cx="60" cy="99" r="2.6" fill="#a06a00" />
          </g>
        )}

        {/* A thinking cap from level 5 (the crown takes its place at 9). */}
        {capped && (
          <g>
            <path d={`M46 ${top + 6}Q60 ${top + 12} 74 ${top + 6}V${top - 2}H46Z`} fill={ink} />
            <path d={`M60 ${top - 18}L90 ${top - 7}L60 ${top + 4}L30 ${top - 7}Z`} fill={ink} stroke="#0e0a26" strokeWidth="2" strokeLinejoin="round" />
            <path d={`M60 ${top - 7}L84 ${top - 4}V${top + 8}`} fill="none" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="84" cy={top + 10} r="3.5" fill="#ffd23f" />
          </g>
        )}

        {/* Sparkles at the top level. */}
        {level >= 10 && (
          <g fill="#ffd23f" stroke="#a06a00" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M12 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
            <path d="M106 30l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" />
            <path d="M104 84l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
          </g>
        )}

        {/* A crown: three stars for a friend, level 9 for the child's own Gridling. */}
        {crowned && (
          <g>
            <path
              d={`M42 ${top + 4}L40 ${top - 16}L50 ${top - 7}L60 ${top - 20}L70 ${top - 7}L80 ${top - 16}L78 ${top + 4}Z`}
              fill="#ffd23f"
              stroke="#a06a00"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="60" cy={top - 4} r="3.5" fill="#ff5d73" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** The egg a Gridling waits in. `cracks` (0 to 3) draws it breaking open. */
export function Egg({ hue, size = 96, wobble = false, cracks = 0 }: { hue: number; size?: number; wobble?: boolean; cracks?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="An egg" className={wobble ? 'egg wobble' : 'egg'}>
      <ellipse cx="60" cy="110" rx="30" ry="5" fill="#000" opacity="0.12" />
      <path d="M60 12C84 12 98 50 98 74C98 98 82 110 60 110C38 110 22 98 22 74C22 50 36 12 60 12Z" fill={`hsl(${hue} 80% 90%)`} stroke={`hsl(${hue} 45% 40%)`} strokeWidth="4" />
      <g fill={`hsl(${hue} 70% 68%)`}>
        <circle cx="46" cy="50" r="8" />
        <circle cx="76" cy="66" r="10" />
        <circle cx="48" cy="86" r="7" />
        <circle cx="70" cy="34" r="5" />
      </g>
      <g fill="none" stroke={`hsl(${hue} 45% 28%)`} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        {cracks >= 1 && <path d="M60 14l-6 12 9 8-8 10" />}
        {cracks >= 2 && <path d="M55 44l10 9-9 10 8 9M55 44l-14 6-6 12" />}
        {cracks >= 3 && <path d="M64 72l-9 9 8 10-5 12M64 72l16 4 8 12M35 62l-8 10" />}
      </g>
    </svg>
  );
}

/**
 * An egg to tap open: three taps, each cracking it a little more. Tapping is
 * the fun part, so nothing hatches by itself.
 */
export function HatchEgg({ hue, size = 150, taps, onTap, label }: { hue: number; size?: number; taps: number; onTap(): void; label: string }) {
  return (
    <button type="button" className="hatch-egg" onClick={onTap} aria-label={label}>
      {/* A new key on every tap replays the shake. */}
      <span className={taps > 0 ? 'hatch-shake' : 'hatch-idle'} key={taps}>
        <Egg hue={hue} size={size} cracks={taps} />
      </span>
    </button>
  );
}
