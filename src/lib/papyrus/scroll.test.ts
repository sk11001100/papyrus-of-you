import { describe, expect, it } from 'vitest';
import type { Chronicle } from '@/lib/github';
import { SAMPLE_DATE, SAMPLES } from './samples';
import { renderScroll } from './scroll';
import { isWellFormedDocument } from './testing';

const draw = (chronicle: Chronicle) => renderScroll(chronicle, { now: SAMPLE_DATE });
const samples = Object.entries(SAMPLES) as Array<[string, Chronicle]>;

/** The scroll without its embedded fonts, which are most of its bytes and none of its logic. */
const withoutFonts = (svg: string) => svg.replace(/base64,[A-Za-z0-9+/=]+/g, 'base64,');

describe('renderScroll', () => {
  it.each(samples)('draws the "%s" sample as a well-formed SVG document', (_name, chronicle) => {
    const { svg } = draw(chronicle);
    expect(isWellFormedDocument(svg)).toBe(true);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1000"')).toBe(true);
    expect(withoutFonts(svg)).not.toMatch(/NaN|undefined|\[object/);
  });

  it.each(samples)('refers only to definitions it contains in the "%s" sample', (_name, chronicle) => {
    const svg = withoutFonts(draw(chronicle).svg);
    for (const [, id] of svg.matchAll(/url\(#([\w-]+)\)/g)) {
      expect(svg).toContain(`id="${id}"`);
    }
  });

  it('draws the same scroll for the same chronicle', () => {
    expect(draw(SAMPLES.grave).svg).toBe(draw(SAMPLES.grave).svg);
  });

  it('draws different scrolls for different accounts with the same record', () => {
    const other = draw({ ...SAMPLES.grave, login: 'hunefer' }).svg;
    expect(withoutFonts(other)).not.toBe(withoutFonts(draw(SAMPLES.grave).svg));
  });

  it('describes itself for screen readers, three ways', () => {
    const { svg, alt } = draw(SAMPLES.grave);
    expect(alt).toMatch(/^The weighing of the pull request, for ani\./);
    expect(svg).toContain('role="img"');
    expect(svg).toContain(`aria-label="${alt.replace(/"/g, '&quot;')}"`);
    expect(svg).toContain('<title>The Papyrus of ani</title>');
    expect(svg).toContain(`<desc>${alt}</desc>`);
  });

  it('carries its own fonts, so it works inside an <img> tag', () => {
    const { svg } = draw(SAMPLES.grave);
    expect(svg.match(/@font-face/g)).toHaveLength(3);
    expect(svg).not.toMatch(/(href|src)="https?:/);
    expect(svg).not.toMatch(/url\(["']?https?:/);
  });

  it('contains no script and no link to anywhere else', () => {
    const svg = withoutFonts(draw(SAMPLES.long).svg);
    expect(svg).not.toMatch(/<script|<foreignObject|<a\b|javascript:|\son\w+=/i);
  });

  it('escapes a hostile display name instead of letting it become markup', () => {
    const { svg } = draw({ ...SAMPLES.grave, name: '</text><script>alert(1)</script>' });
    expect(isWellFormedDocument(svg)).toBe(true);
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;/text&gt;&lt;script&gt;');
  });

  it('writes the verdict one letter at a time', () => {
    const { svg, judgement } = draw(SAMPLES.grave);
    const letters = [...judgement.line].length;
    expect(svg.match(/<tspan style="animation:w\d+ /g)).toHaveLength(letters);
    expect(svg).toContain(`@keyframes w${letters - 1}{`);
    expect(svg).not.toContain(`@keyframes w${letters}{`);
  });

  it('wakes Ammit only for a failed weighing', () => {
    expect(draw(SAMPLES.grave).svg).toContain('@keyframes jaw');
    expect(draw(SAMPLES.devoured).svg).toContain('class="jaw"');
    expect(withoutFonts(draw(SAMPLES.light).svg)).not.toContain('jaw');
    expect(withoutFonts(draw(SAMPLES.empty).svg)).not.toContain('jaw');
  });

  it('stands still for readers who asked for reduced motion', () => {
    expect(draw(SAMPLES.grave).svg).toContain('@media (prefers-reduced-motion:reduce){*{animation:none!important}}');
  });

  it('sets a long username smaller, with readable hyphens', () => {
    const svg = draw(SAMPLES.long).svg;
    const size = Number(svg.match(/class="f-k" font-size="([\d.]+)"/)?.[1]);
    expect(size).toBeLessThan(64);
    expect(size).toBeGreaterThan(30);
    expect(svg).toContain('a<tspan class="f-sc"');
    expect(draw(SAMPLES.grave).svg).toContain('class="f-k" font-size="64"');
  });

  it('stays small enough to load quickly', () => {
    for (const [, chronicle] of samples) {
      expect(draw(chronicle).svg.length).toBeLessThan(200_000);
    }
  });

  it('uses the current year when no date is given', () => {
    expect(() => renderScroll(SAMPLES.grave)).not.toThrow();
  });
});
