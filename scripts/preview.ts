/**
 * Draws the sample scrolls to `.preview/` without calling GitHub.
 * Open the files in a browser to look at them.
 *
 * It also refreshes `docs/sample.svg`, the picture at the top of the README.
 *
 * Run with `npm run preview`.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { SAMPLE_DATE, SAMPLES } from '../src/lib/papyrus/samples';
import { renderScroll } from '../src/lib/papyrus/scroll';

const out = new URL('../.preview/', import.meta.url);
await mkdir(out, { recursive: true });

for (const [name, chronicle] of Object.entries(SAMPLES)) {
  const { svg, judgement } = renderScroll(chronicle, { now: SAMPLE_DATE });
  await writeFile(new URL(`${name}.svg`, out), svg);
  if (name === 'grave') await writeFile(new URL('../docs/sample.svg', import.meta.url), svg);
  console.log(
    `${name.padEnd(9)} ${judgement.verdict.padEnd(9)} tilt ${String(judgement.tilt).padStart(5)}  ${(svg.length / 1024).toFixed(0)} kB  "${judgement.line}"`,
  );
}
