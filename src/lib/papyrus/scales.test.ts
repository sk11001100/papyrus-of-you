import { describe, expect, it } from 'vitest';
import { drawScales, scalesStyles } from './scales';
import { isWellFormed } from './testing';

const load = { title: 'PR #1503', detail: '+4,812 \u221212', weight: 4824 };

describe('scalesStyles', () => {
  it('rests each part at the verdict, so a still picture shows the outcome', () => {
    const css = scalesStyles(11);
    expect(css).toContain('.beam{transform:rotate(-11deg)');
    // The end of a 160-unit arm turned by 11 degrees: 160·sin(11°) down, 160·(1−cos(11°)) inwards.
    expect(css).toContain('.pan-l{transform:translate(2.94px,30.53px)');
    expect(css).toContain('.pan-r{transform:translate(-2.94px,-30.53px)');
  });

  it('moves the pans the other way when the feather is heavier', () => {
    const css = scalesStyles(-11);
    expect(css).toContain('.beam{transform:rotate(11deg)');
    expect(css).toContain('.pan-l{transform:translate(2.94px,-30.53px)');
    expect(css).toContain('.pan-r{transform:translate(-2.94px,30.53px)');
  });

  it('starts and ends every cycle level, so the loop has no jump', () => {
    for (const tilt of [-11, -3, 0, 0.1, 6, 11]) {
      const css = scalesStyles(tilt);
      expect(css).toMatch(/@keyframes beam\{0%\{transform:rotate\(0deg\)\}.*100%\{transform:rotate\(0deg\)\}\}/);
      expect(css).toMatch(/@keyframes pan-l\{0%\{transform:translate\(0px,0px\)\}.*100%\{transform:translate\(0px,0px\)\}\}/);
    }
  });

  it('wobbles before settling when the verdict is level', () => {
    expect(scalesStyles(0)).toContain('25%{transform:rotate(-2.2deg)}');
  });

  it('never writes a broken number', () => {
    for (const tilt of [-11, 0, 0.1, 11]) {
      expect(scalesStyles(tilt)).not.toMatch(/NaN|undefined|-0px|-0deg/);
    }
  });
});

describe('drawScales', () => {
  it('draws well-formed SVG', () => {
    expect(isWellFormed(drawScales({ x: 520, y: 500, tilt: 11, load }))).toBe(true);
    expect(isWellFormed(drawScales({ x: 520, y: 500, tilt: -11, load: null }))).toBe(true);
  });

  it('letters the pull request under its pan and LGTM under the feather', () => {
    const svg = drawScales({ x: 520, y: 500, tilt: 11, load });
    expect(svg).toContain('>PR #1503<');
    expect(svg).toContain('>+4,812 \u221212<');
    expect(svg).toContain('>LGTM<');
  });

  it('leaves the pan empty and says so when there is nothing to weigh', () => {
    const svg = drawScales({ x: 520, y: 500, tilt: -11, load: null });
    expect(svg).toContain('>nothing<');
    expect(svg).not.toContain('PR #');
  });

  it('escapes its lettering', () => {
    const svg = drawScales({ x: 520, y: 500, tilt: 0, load: { ...load, title: '<b>&' } });
    expect(svg).toContain('&lt;b&gt;&amp;');
    expect(isWellFormed(svg)).toBe(true);
  });

  it('repeats the resting pose as attributes for renderers without CSS', () => {
    const svg = drawScales({ x: 520, y: 500, tilt: 11, load });
    expect(svg).toContain('<g class="beam" transform="rotate(-11)">');
    expect(svg).toContain('<g class="pan-l" transform="translate(2.94 30.53)">');
    expect(drawScales({ x: 520, y: 500, tilt: 0, load })).toContain('<g class="beam">');
  });
});
