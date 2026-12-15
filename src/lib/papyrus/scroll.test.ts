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

describe('the share card of a scroll', () => {
  it.each(samples)('is a well-formed SVG document in the shape of a link preview for the "%s" sample', (_name, chronicle) => {
    const { card } = draw(chronicle);
    expect(isWellFormedDocument(card)).toBe(true);
    expect(card.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"')).toBe(true);
    expect(card).not.toMatch(/NaN|undefined|\[object/);
  });

  it.each(samples)('refers only to definitions it contains in the "%s" sample', (_name, chronicle) => {
    const { card } = draw(chronicle);
    for (const [, id] of card.matchAll(/url\(#([\w-]+)\)/g)) {
      expect(card).toContain(`id="${id}"`);
    }
  });

  it('shows the same drawing as the scroll', () => {
    const { card, svg } = draw(SAMPLES.grave);
    const verdict = svg.match(/<text[^>]*xml:space="preserve">.*?<\/text>/)?.[0];
    expect(card).toContain('<title>The Papyrus of ani</title>');
    expect(card).toContain('>ani</text>');
    expect(verdict).toBeDefined();
    expect(card).toContain(verdict);
  });

  it('carries no fonts and no motion: its renderer has the first and ignores the second', () => {
    const { card } = draw(SAMPLES.devoured);
    expect(card).not.toContain('@font-face');
    expect(card).not.toContain('@keyframes');
    expect(card.length).toBeLessThan(80_000);
  });

  it('rests the beam at the verdict, as an attribute', () => {
    const { card, judgement } = draw(SAMPLES.grave);
    expect(judgement.tilt).toBeGreaterThan(0);
    expect(card).toContain(`class="beam" transform="rotate(${-judgement.tilt})"`);
  });

  it('hangs the sheet in the middle and lets its foot run off into shadow', () => {
    const { card } = draw(SAMPLES.grave);
    expect(card).toContain('<g transform="translate(60 0) scale(0.9)">');
    expect(card).toContain('fill="url(#shadow)"');
  });

  it('writes the deleted lines with a stroke its typefaces have', () => {
    const minus = String.fromCodePoint(0x2212);
    const dash = String.fromCodePoint(0x2013);
    expect(draw(SAMPLES.grave).svg).toContain(`>+4,812 ${minus}12<`);
    expect(draw(SAMPLES.grave).card).toContain(`>+4,812 ${dash}12<`);
  });
});
