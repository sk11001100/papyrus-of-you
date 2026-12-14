import { BARE, GOLD, INK, OCHRE, TEAL } from './palette';
import { escapeXml, num } from './xml';

/** Half the length of the beam: the distance from the pivot to where a pan hangs. */
const ARM = 160;
/** How far below the beam a pan's dish hangs. */
const DROP = 116;
/** One full weighing, from level beam to verdict and back, in seconds. */
export const CYCLE_SECONDS = 9;

export interface ScalesOptions {
  /** Where the foot of the stand meets the ground. */
  x: number;
  y: number;
  /** Degrees. Positive: the left pan, with the pull request, sinks. */
  tilt: number;
  /** What lies in the left pan. `null` leaves it empty. */
  load: { title: string; detail: string; weight: number } | null;
}

/** Where the end of the beam is, relative to where it is when the beam is level. */
function swing(tilt: number, side: -1 | 1): { dx: number; dy: number } {
  const radians = (tilt * Math.PI) / 180;
  return {
    dx: side * ARM * (Math.cos(radians) - 1),
    dy: -side * ARM * Math.sin(radians),
  };
}

/**
 * The beam doesn't just move to its answer: it tips, swings back a little and
 * settles, the way a real balance does. A level verdict still gets a small
 * wobble, so that something is seen to be weighed.
 */
function swingStops(tilt: number): number[] {
  if (Math.abs(tilt) < 2) return [0, 2.2, -1.3, tilt, tilt, 0];
  return [0, tilt, tilt * 0.64, tilt, tilt, 0];
}

const STOPS_AT = [0, 25, 40, 55, 90, 100];

function keyframes(name: string, frames: string[]): string {
  return `@keyframes ${name}{${frames.map((frame, i) => `${STOPS_AT[i]}%{transform:${frame}}`).join('')}}`;
}

/**
 * The stylesheet that sets the scales in motion. Without animation (a static
 * renderer, or a reader who asked for reduced motion) the beam rests at its
 * verdict, because that pose is also the plain `transform` of each part.
 */
export function scalesStyles(tilt: number): string {
  const stops = swingStops(tilt);
  const ease = 'cubic-bezier(.45,0,.55,1)';
  const pan = (side: -1 | 1) =>
    stops.map((stop) => {
      const { dx, dy } = swing(stop, side);
      return `translate(${num(dx)}px,${num(dy)}px)`;
    });
  const rest = (side: -1 | 1) => {
    const { dx, dy } = swing(tilt, side);
    return `translate(${num(dx)}px,${num(dy)}px)`;
  };

  return (
    keyframes('beam', stops.map((stop) => `rotate(${num(-stop)}deg)`)) +
    keyframes('pan-l', pan(-1)) +
    keyframes('pan-r', pan(1)) +
    `.beam{transform:rotate(${num(-tilt)}deg);animation:beam ${CYCLE_SECONDS}s ${ease} infinite}` +
    `.pan-l{transform:${rest(-1)};animation:pan-l ${CYCLE_SECONDS}s ${ease} infinite}` +
    `.pan-r{transform:${rest(1)};animation:pan-r ${CYCLE_SECONDS}s ${ease} infinite}`
  );
}

/** A pan: three cords and a shallow dish. Drawn from the point where it hangs. */
const PAN =
  `<path d="M0 0L-40 ${DROP}M0 0L40 ${DROP}M0 0V${DROP}" stroke="${INK}" stroke-width="1.1"/>` +
  `<path d="M-50 ${DROP}Q0 ${DROP + 24} 50 ${DROP}Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;

/** The jar that holds the pull request, the way the heart is held in the original. Bigger for bigger work. */
function jar(weight: number): string {
  const size = 0.72 + 0.5 * Math.min(1, Math.log10(weight + 1) / 5);
  return (
    `<g transform="translate(0 ${DROP}) scale(${num(size)}) translate(0 ${-DROP})">` +
    `<path d="M-14 116C-24 104 -22 82 -12 78L-14 70H14L12 78C22 82 24 104 14 116Z" fill="${OCHRE}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M-12 78C-22 74 -24 88 -16 92M12 78C22 74 24 88 16 92" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `</g>`
  );
}

/** The feather of Ma'at, standing in its pan. */
const FEATHER =
  `<path d="M0 116C-2 90 -4 60 2 40C10 34 16 40 12 48C8 70 6 96 4 116Z" fill="${BARE}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
  `<path d="M2 110L-6 100M2 96L-6 86M2 82L-6 72M4 66L-4 56M8 52L2 44" stroke="${INK}" stroke-width=".9"/>`;

/** The balance: stand, beam, plumb line and two pans. */
export function drawScales({ x, y, tilt, load }: ScalesOptions): string {
  const pivot = y - 272;
  const label = (text: string, dy: number, cls: string, size: number, fill: string) =>
    `<text x="0" y="${dy}" class="${cls}" font-size="${size}" fill="${fill}" text-anchor="middle">${escapeXml(text)}</text>`;

  return (
    // Stand: foot, post and the wedge the beam rests on.
    `<path d="M${x - 30} ${y}H${x + 30}L${x + 20} ${y - 14}H${x - 20}Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M${x - 6} ${y - 14}V${pivot - 2}H${x + 6}V${y - 14}Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M${x} ${pivot - 18}l-10 16h20z" fill="${TEAL}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    // Beam, with the plumb bob that shows how far it is from level.
    `<g transform="translate(${x} ${pivot})"><g class="beam"${rotation(-tilt)}>` +
    `<rect x="${-ARM}" y="-4" width="${ARM * 2}" height="8" rx="3" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M0 4V70" stroke="${INK}" stroke-width="1.2"/>` +
    `<path d="M-5 70h10l-5 12z" fill="${INK}"/>` +
    `</g></g>` +
    // Left pan: the pull request.
    `<g transform="translate(${x - ARM} ${pivot})"><g class="pan-l"${translation(swing(tilt, -1))}>` +
    PAN +
    (load
      ? jar(load.weight) + label(load.title, 162, 'f-sc', 15, INK) + label(load.detail, 180, 'f-i', 14, OCHRE)
      : label('nothing', 162, 'f-i', 15, OCHRE)) +
    `</g></g>` +
    // Right pan: the feather.
    `<g transform="translate(${x + ARM} ${pivot})"><g class="pan-r"${translation(swing(tilt, 1))}>` +
    PAN +
    FEATHER +
    label('LGTM', 162, 'f-sc', 15, INK) +
    `</g></g>`
  );
}

// The resting pose is repeated as plain attributes for renderers that ignore
// stylesheets altogether. CSS, where it is understood, takes precedence.
function rotation(degrees: number): string {
  return degrees === 0 ? '' : ` transform="rotate(${num(degrees)})"`;
}

function translation({ dx, dy }: { dx: number; dy: number }): string {
  return dx === 0 && dy === 0 ? '' : ` transform="translate(${num(dx)} ${num(dy)})"`;
}
