import { hash, rngFor } from '@/lib/seed';
import { UMBER } from './palette';

export interface SheetSize {
  width: number;
  height: number;
}

/** How far the torn edge stays from the border of the image, on average. */
const MARGIN = 15;
/** Distance between two points of the torn edge. */
const STEP = 6;

/**
 * One torn side: a random walk that is pulled back towards the middle, so the
 * edge wanders without drifting away, plus the odd nick where a fibre broke off.
 */
function wander(count: number, random: () => number): number[] {
  const offsets: number[] = [];
  let offset = 0;
  for (let i = 0; i < count; i++) {
    offset += (random() - 0.5) * 2.2 - offset * 0.06;
    const nick = random() < 0.03 ? -(1 + random() * 3) : 0;
    offsets.push(offset + nick);
  }
  return offsets;
}

/** The outline of the sheet. Each account tears its papyrus differently. */
export function tornEdge(seed: string, { width, height }: SheetSize): string {
  const rng = rngFor(seed, 'edge');
  const across = Math.floor((width - 2 * MARGIN) / STEP);
  const down = Math.floor((height - 2 * MARGIN) / STEP);
  const points: Array<[number, number]> = [];

  wander(across, rng.next).forEach((o, i) => points.push([MARGIN + i * STEP, MARGIN + o]));
  wander(down, rng.next).forEach((o, i) => points.push([width - MARGIN - o, MARGIN + i * STEP]));
  wander(across, rng.next).forEach((o, i) => points.push([width - MARGIN - i * STEP, height - MARGIN - o]));
  wander(down, rng.next).forEach((o, i) => points.push([MARGIN + o, height - MARGIN - i * STEP]));

  return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
}

/**
 * The blank papyrus: a warm sheet, darker towards its edges, with stains, a
 * weave of fibres and a singed rim. Everything is drawn by filters and
 * gradients, so there is no photograph to download.
 *
 * Returns the `<defs>` content and the layers, which must be drawn inside a
 * group clipped to `url(#edge)`.
 */
export function drawSheet(seed: string, size: SheetSize): { defs: string; layers: string } {
  const { width, height } = size;
  const edge = tornEdge(seed, size);
  // feTurbulence takes an integer seed. Keep it small: some renderers truncate it.
  const noise = hash(`${seed.toLowerCase()}\u0000stains`) % 997;
  const full = `width="${width}" height="${height}"`;

  const defs = [
    `<clipPath id="edge"><path d="${edge}"/></clipPath>`,
    `<radialGradient id="sheet" cx=".5" cy=".44" r=".78">` +
      `<stop offset="0" stop-color="#f0deb2"/>` +
      `<stop offset=".5" stop-color="#e6cd9a"/>` +
      `<stop offset=".82" stop-color="#d6b680"/>` +
      `<stop offset="1" stop-color="#b48f57"/>` +
      `</radialGradient>`,
    // Large soft stains.
    `<filter id="stains" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency=".0045 .007" numOctaves="4" seed="${noise}"/>` +
      `<feColorMatrix values="0 0 0 0 .48 0 0 0 0 .33 0 0 0 0 .18 1.25 0 0 0 -.6"/>` +
      `</filter>`,
    // Fine grain, so flat areas don't look printed.
    `<filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="${noise + 1}"/>` +
      `<feColorMatrix values="0 0 0 0 .2 0 0 0 0 .13 0 0 0 0 .07 0 0 0 .5 -.19"/>` +
      `</filter>`,
    `<filter id="singe" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="9"/></filter>`,
    // Papyrus is two layers of reed strips laid crosswise. The top layer runs across.
    `<pattern id="weft" width="${width}" height="9" patternUnits="userSpaceOnUse">` +
      `<path d="M0 2H${width}" stroke="${UMBER}" stroke-width="1.2" opacity=".13"/>` +
      `<path d="M0 6H${width}" stroke="${UMBER}" stroke-width=".5" opacity=".12"/>` +
      `</pattern>`,
    `<pattern id="warp" width="13" height="${height}" patternUnits="userSpaceOnUse">` +
      `<path d="M3 0V${height}" stroke="${UMBER}" stroke-width=".8" opacity=".07"/>` +
      `<path d="M9.5 0V${height}" stroke="${UMBER}" stroke-width=".4" opacity=".08"/>` +
      `</pattern>`,
  ].join('');

  const layers = [
    `<rect ${full} fill="url(#sheet)"/>`,
    `<rect ${full} filter="url(#stains)"/>`,
    `<rect ${full} fill="url(#warp)"/>`,
    `<rect ${full} fill="url(#weft)"/>`,
    `<rect ${full} filter="url(#grain)"/>`,
    `<path d="${edge}" fill="none" stroke="#4a2c12" stroke-width="16" opacity=".55" filter="url(#singe)"/>`,
    `<path d="${edge}" fill="none" stroke="#3a2210" stroke-width="2.5" opacity=".5"/>`,
  ].join('');

  return { defs, layers };
}

