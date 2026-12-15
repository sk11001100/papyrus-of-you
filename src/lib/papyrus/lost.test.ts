import { describe, expect, it } from 'vitest';
import type { ChronicleErrorCode } from '@/lib/github';
import { renderLostScroll } from './lost';
import { isWellFormedDocument } from './testing';

const CODES: ChronicleErrorCode[] = ['invalid_login', 'not_found', 'rate_limited', 'upstream'];

describe('renderLostScroll', () => {
  it.each(CODES)('draws a well-formed scroll for %s', (code) => {
    const { svg, alt } = renderLostScroll(code, 'ani');
    expect(isWellFormedDocument(svg)).toBe(true);
    expect(svg).toContain('viewBox="0 0 1200 640"');
    expect(alt.length).toBeGreaterThan(40);
  });

  it('says which name could not be found', () => {
    const { svg, alt } = renderLostScroll('not_found', 'nobody-here');
    expect(alt).toMatch(/^This scroll is lost\. The scribes searched every shelf for \u201cnobody-here\u201d\./);
    expect(svg).toContain('THIS SCROLL IS LOST.');
  });

  it('never letters a malformed name at the head of the sheet', () => {
    const hostile = '"><script>alert(1)</script>';
    const { svg } = renderLostScroll('invalid_login', hostile);
    expect(isWellFormedDocument(svg)).toBe(true);
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('>nobody</text>');
  });

  it.each(CODES)('draws a share card that shows the whole notice for %s', (code) => {
    const { card } = renderLostScroll(code, 'ani');
    expect(isWellFormedDocument(card)).toBe(true);
    expect(card).toContain('viewBox="0 0 1200 630"');
    // The notice is barely taller than a card, so it is shrunk a little and nothing runs off.
    expect(card).toContain('scale(0.98)');
    expect(card).not.toContain('fill="url(#shadow)"');
    expect(card).not.toContain('@font-face');
  });

  it('draws the same notice every time', () => {
    expect(renderLostScroll('rate_limited', 'ani').svg).toBe(renderLostScroll('rate_limited', 'ani').svg);
  });
});
