/**
 * Draws the sample scrolls to `.preview/` without calling GitHub.
 * Open the files in a browser to look at them.
 *
 * It also refreshes the pictures the README shows: `docs/sample.svg` at the
 * top and the gallery in `docs/samples/`.
 *
 * Run with `npm run preview`.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { renderLostScroll } from '../src/lib/papyrus/lost';
import { SAMPLE_DATE, SAMPLES } from '../src/lib/papyrus/samples';
import { renderScroll } from '../src/lib/papyrus/scroll';

/** The samples shown in the README gallery. */
const GALLERY: ReadonlyArray<keyof typeof SAMPLES> = ['light', 'balanced', 'devoured', 'empty'];

const preview = new URL('../.preview/', import.meta.url);
const docs = new URL('../docs/', import.meta.url);
await mkdir(preview, { recursive: true });
await mkdir(new URL('samples/', docs), { recursive: true });

for (const [name, chronicle] of Object.entries(SAMPLES)) {
  const { svg, judgement } = renderScroll(chronicle, { now: SAMPLE_DATE });
  await writeFile(new URL(`${name}.svg`, preview), svg);
  if (name === 'grave') await writeFile(new URL('sample.svg', docs), svg);
  if (GALLERY.includes(name as keyof typeof SAMPLES)) await writeFile(new URL(`samples/${name}.svg`, docs), svg);
  console.log(
    `${name.padEnd(9)} ${judgement.verdict.padEnd(9)} tilt ${String(judgement.tilt).padStart(5)}  ${(svg.length / 1024).toFixed(0)} kB  "${judgement.line}"`,
  );
}

const lost = renderLostScroll('not_found', 'nobody-by-this-name');
await writeFile(new URL('lost.svg', preview), lost.svg);
await writeFile(new URL('samples/lost.svg', docs), lost.svg);
console.log(`lost      not_found                    ${(lost.svg.length / 1024).toFixed(0)} kB`);
