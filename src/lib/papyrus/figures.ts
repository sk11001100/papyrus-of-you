import { BARE, CLAY, GOLD, INK, SOOT, TEAL } from './palette';
import { num } from './xml';

/**
 * The cast of the weighing scene, after the Papyrus of Ani. Every figure
 * stands on the ground line: its origin is the point between its feet.
 */

/** A limb: a thick stroke in skin colour with an ink outline. */
function limb(d: string, width: number, color = CLAY, extra = 'stroke-linecap="round" stroke-linejoin="round"'): string {
  return (
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 3}" ${extra}/>` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`
  );
}

/** A pleated linen kilt. `hem` is the y of its lower edge. */
function kilt(hem: number): string {
  const pleat = (x1: number, x2: number) =>
    `<path d="M${x1} -138L${x2} ${hem - 4}" stroke="${INK}" stroke-width=".7"/>`;
  return (
    `<path d="M-18 -142L22 -142L36 ${hem}L-20 ${hem}Z" fill="${BARE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    pleat(-4, 2) +
    pleat(4, 13) +
    pleat(12, 24) +
    pleat(20, 35)
  );
}

/** Chest, broad collar and neck, shared by everyone who stands upright. */
function torso(): string {
  return (
    `<path d="M-24 -198L24 -198L16 -142L-14 -142Z" fill="${CLAY}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M-22 -198Q0 -172 22 -198" fill="${GOLD}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M-18 -194Q0 -176 18 -194M-14 -190Q0 -180 14 -190" fill="none" stroke="${TEAL}" stroke-width="2.4"/>`
  );
}

const NECK = `<path d="M-6 -200V-206H8V-200Z" fill="${CLAY}"/>`;

const STANDING_LEGS =
  limb('M-6 -96L-16 -2M8 -96L24 -2', 10, CLAY, 'stroke-linecap="round"') +
  `<path d="M-26 0H-8M14 0H36" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;

/** The account's owner, one hand raised in greeting, waiting for the verdict. */
export function drawAuthor(x: number, y: number): string {
  return (
    `<g transform="translate(${x} ${y})">` +
    STANDING_LEGS +
    kilt(-86) +
    torso() +
    limb('M-16 -190L-30 -150L-4 -128', 7) +
    limb('M18 -192L40 -222L46 -250', 7) +
    NECK +
    // Face in profile, then the wig over it.
    `<path d="M2 -236C10 -236 14 -230 14 -224L20 -216L14 -213L16 -206L10 -200L0 -198Z" fill="${CLAY}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M6 -242C-6 -244 -16 -236 -16 -222C-16 -208 -14 -198 -8 -190L6 -194L4 -206C2 -214 4 -224 8 -226C10 -232 10 -238 6 -242Z" fill="${SOOT}"/>` +
    `<circle cx="10" cy="-223" r="1.6" fill="${INK}"/>` +
    `</g>`
  );
}

/** Anubis, the jackal-headed god, kneeling to steady the plumb line. */
export function drawAnubis(x: number, y: number): string {
  return (
    `<g transform="translate(${x} ${y})">` +
    limb('M-4 -64L34 -64L34 0', 10, CLAY, 'stroke-linejoin="round"') +
    limb('M-8 -60L-6 -2L-46 -2', 10, CLAY, 'stroke-linejoin="round"') +
    `<g transform="translate(0 60)">` +
    `<path d="M-18 -142L22 -142L36 -112L-20 -112Z" fill="${BARE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M-4 -138L2 -116M4 -138L13 -116M12 -138L24 -116M20 -138L35 -116" stroke="${INK}" stroke-width=".7"/>` +
    torso() +
    limb('M16 -188L46 -170L60 -184', 7) +
    limb('M-18 -190L-10 -150L18 -142', 7) +
    NECK +
    // Ears, the long muzzle, and the striped headcloth behind them.
    `<path d="M-14 -232L-10 -268L0 -238ZM-2 -236L6 -270L10 -236Z" fill="${SOOT}"/>` +
    `<path d="M-12 -236C-4 -244 8 -240 14 -232L44 -220L42 -212L12 -208L2 -198L-12 -200Z" fill="${SOOT}"/>` +
    `<path d="M-16 -230C-20 -214 -18 -200 -10 -186L4 -190L0 -214Z" fill="${TEAL}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<circle cx="12" cy="-226" r="2" fill="${GOLD}"/>` +
    `</g>` +
    `</g>`
  );
}

export interface Pose {
  /** 1 is the size the figures have in the weighing scene. */
  scale?: number;
  /** Which way the figure looks. */
  facing?: 'left' | 'right';
}

function place(x: number, y: number, drawnFacing: 'left' | 'right', { scale = 1, facing = drawnFacing }: Pose): string {
  const flip = facing === drawnFacing ? 1 : -1;
  return flip === 1 && scale === 1
    ? `translate(${x} ${y})`
    : `translate(${x} ${y}) scale(${num(flip * scale)} ${num(scale)})`;
}

/** Thoth, the ibis-headed scribe of the gods, with his palette and reed pen. */
export function drawThoth(x: number, y: number, pose: Pose = {}): string {
  return (
    `<g transform="${place(x, y, 'right', { facing: 'left', ...pose })}">` +
    STANDING_LEGS +
    kilt(-86) +
    torso() +
    limb('M18 -190L40 -160L56 -170', 7) +
    limb('M-16 -190L-6 -150L30 -160', 7) +
    NECK +
    // Head, the curved ibis beak, and the headcloth.
    `<ellipse cx="2" cy="-226" rx="12" ry="10" fill="${SOOT}"/>` +
    `<path d="M10 -228C30 -228 46 -216 52 -196C44 -210 30 -220 10 -220Z" fill="${SOOT}"/>` +
    `<path d="M-12 -228C-18 -212 -16 -200 -8 -186L6 -190L2 -214Z" fill="${TEAL}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<circle cx="6" cy="-228" r="2" fill="${GOLD}"/>` +
    // Palette and pen.
    `<rect x="52" y="-178" width="10" height="34" fill="${BARE}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M34 -150L62 -186" stroke="${INK}" stroke-width="2"/>` +
    `</g>`
  );
}

/**
 * Ammit: crocodile head, lion's mane and forequarters, hippopotamus behind.
 * She eats whatever fails the weighing. When `awake`, her lower jaw carries the
 * class `jaw`, which the scroll's stylesheet animates; asleep, her eye is shut.
 */
export function drawAmmit(x: number, y: number, awake: boolean, pose: Pose = {}): string {
  const leg = (d: string) => limb(d, 10, GOLD, 'stroke-linecap="round"');
  const teeth = (d: string) => `<path d="${d}" fill="none" stroke="${BARE}" stroke-width="1.4"/>`;
  const eye = awake
    ? `<circle cx="-44" cy="-102" r="2.6" fill="${INK}"/>`
    : `<path d="M-48 -102Q-44 -99 -40 -102" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;

  return (
    `<g transform="${place(x, y, 'left', pose)}">` +
    leg('M30 -40V-2') +
    leg('M14 -36V-2') +
    leg('M-30 -46V-2') +
    leg('M-44 -46V-2') +
    `<path d="M44 -66q14 4 12 22" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<ellipse cx="6" cy="-62" rx="46" ry="30" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M-26 -104C-54 -108 -68 -80 -60 -44L-22 -40C-14 -60 -12 -86 -26 -104Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M-26 -104C-54 -108 -68 -80 -60 -44L-22 -40C-14 -60 -12 -86 -26 -104Z" fill="url(#mane)" opacity=".5"/>` +
    // Upper jaw.
    `<path d="M-30 -110L-104 -100L-104 -92L-34 -90Z" fill="${TEAL}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    teeth('M-100 -92l4 5l4 -5l4 5l4 -5l4 5l4 -5l4 5l4 -5l4 5') +
    // Lower jaw, hinged where it meets the head.
    `<g transform="translate(-34 -90)"><g${awake ? ' class="jaw"' : ''}>` +
    `<path d="M0 0L-66 2L-64 9L-2 10Z" fill="${TEAL}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    teeth('M-62 2l4 -5l4 5l4 -5l4 5l4 -5l4 5l4 -5l4 5') +
    `</g></g>` +
    eye +
    `<path d="M-28 -110C-40 -124 -60 -122 -70 -106" fill="none" stroke="${TEAL}" stroke-width="3"/>` +
    `</g>`
  );
}

/** The hatching used for Ammit's mane. Goes in `<defs>`. */
export const MANE_PATTERN =
  `<pattern id="mane" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
  `<path d="M0 0V6" stroke="${INK}" stroke-width="1.15"/>` +
  `</pattern>`;
