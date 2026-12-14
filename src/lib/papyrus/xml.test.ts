import { describe, expect, it } from 'vitest';
import { escapeXml, num } from './xml';

describe('escapeXml', () => {
  it('escapes markup and both kinds of quote', () => {
    expect(escapeXml(`<script>alert("x")</script> & 'y'`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;',
    );
  });

  it('removes characters that are not allowed in XML', () => {
    expect(escapeXml('a\u0000b\u0008c\ufffed')).toBe('abcd');
  });

  it('keeps ordinary text, accents and line breaks', () => {
    expect(escapeXml('Zoë\n+4,812 \u221212')).toBe('Zoë\n+4,812 \u221212');
  });
});

describe('num', () => {
  it('keeps at most two decimals and drops trailing zeros', () => {
    expect(num(2.94)).toBe('2.94');
    expect(num(30.499)).toBe('30.5');
    expect(num(12)).toBe('12');
    expect(num(-0.001)).toBe('0');
  });
});
