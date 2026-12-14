import { describe, expect, it } from 'vitest';
import { judge } from '@/lib/judgement';
import type { Chronicle } from '@/lib/github';
import { roman, truncate, writeCaptions } from './captions';
import { SAMPLE_DATE, SAMPLES } from './samples';

const captionsFor = (chronicle: Chronicle) =>
  writeCaptions(chronicle, judge(chronicle.heaviest, chronicle.login), SAMPLE_DATE);

describe('roman', () => {
  it.each([
    [1, 'I'],
    [4, 'IV'],
    [9, 'IX'],
    [14, 'XIV'],
    [40, 'XL'],
    [90, 'XC'],
    [400, 'CD'],
    [1994, 'MCMXCIV'],
    [2026, 'MMXXVI'],
    [3999, 'MMMCMXCIX'],
  ])('writes %d as %s', (value, numeral) => {
    expect(roman(value)).toBe(numeral);
  });

  it('falls back to digits for what Rome could not count', () => {
    expect(roman(0)).toBe('0');
    expect(roman(-3)).toBe('-3');
    expect(roman(4000)).toBe('4000');
    expect(roman(2.5)).toBe('2.5');
  });
});

describe('truncate', () => {
  it('leaves short text alone', () => {
    expect(truncate('thebes/temple', 44)).toBe('thebes/temple');
  });

  it('cuts long text to the limit, ellipsis included', () => {
    const cut = truncate('a'.repeat(60), 10);
    expect(cut).toBe(`${'a'.repeat(9)}\u2026`);
    expect([...cut]).toHaveLength(10);
  });

  it('does not leave a space before the ellipsis', () => {
    expect(truncate('Son of Ra and more', 8)).toBe('Son of\u2026');
  });

  it('counts an emoji as one character instead of cutting it in half', () => {
    expect(truncate('🐊🐊🐊🐊', 3)).toBe('🐊🐊\u2026');
  });
});

describe('writeCaptions', () => {
  it('numbers the volume by years on GitHub and the year in Roman numerals', () => {
    const captions = captionsFor(SAMPLES.grave);
    expect(captions.volume).toBe('VOL. IX');
    expect(captions.year).toBe('MMXXVI');
  });

  it('starts at volume one for an account opened this year', () => {
    expect(captionsFor(SAMPLES.empty).volume).toBe('VOL. I');
  });

  it('tells the story of a weighed pull request', () => {
    expect(captionsFor(SAMPLES.grave).story).toEqual([
      'Ani the Scribe has opened 128 pull requests in public since 2017.',
      'The heaviest of the last 100, #1503 in thebes/temple, was weighed against a feather.',
      'The pan sank. Thoth asked for changes.',
    ]);
  });

  it('does not say "the last N" when every pull request was looked at', () => {
    expect(captionsFor(SAMPLES.balanced).story[1]).toBe(
      'The heaviest, #1503 in thebes/temple, was weighed against a feather.',
    );
  });

  it('uses the singular for one pull request', () => {
    const story = captionsFor({ ...SAMPLES.grave, pullRequestCount: 1, sampled: 1 }).story;
    expect(story[0]).toBe('Ani the Scribe has opened 1 pull request in public since 2017.');
    expect(story[1]).toBe('It is #1503 in thebes/temple, and it was weighed against a feather.');
  });

  it('tells the story of an account with nothing to weigh', () => {
    const captions = captionsFor(SAMPLES.empty);
    expect(captions.load).toBeNull();
    expect(captions.ammit).toBe('Ammit, asleep');
    expect(captions.story).toEqual([
      'newcomer has not opened a pull request in public yet.',
      'So the scales hold nothing but the feather.',
      'A light heart passes. Ammit sleeps on.',
    ]);
  });

  it('admits it when pull requests exist but none could be read', () => {
    const story = captionsFor({ ...SAMPLES.grave, sampled: 0, heaviest: null }).story;
    expect(story[1]).toBe('The scribes could not unroll any of them today, so the pan is empty.');
  });

  it('falls back to the login when there is no display name', () => {
    expect(captionsFor({ ...SAMPLES.grave, name: '   ' }).story[0]).toMatch(/^ani has opened/);
  });

  it('keeps long names and repository names inside the sheet', () => {
    const captions = captionsFor(SAMPLES.long);
    for (const sentence of captions.story) {
      expect(sentence.length).toBeLessThanOrEqual(112);
    }
  });

  it('gives the same account the same translation and plate every time', () => {
    expect(captionsFor(SAMPLES.grave).translation).toBe(captionsFor(SAMPLES.grave).translation);
    expect(captionsFor(SAMPLES.grave).plate).toMatch(/^Plate [IVX]+\. After the Papyrus of Ani/);
  });

  it('describes the picture in words, including which way the beam went', () => {
    expect(captionsFor(SAMPLES.grave).alt).toContain(
      'pull request #1503 in thebes/temple (+4,812 \u221212 lines) sinks against the feather labelled LGTM.',
    );
    expect(captionsFor(SAMPLES.light).alt).toContain('rises against the feather');
    expect(captionsFor(SAMPLES.balanced).alt).toContain('balances the feather');
    expect(captionsFor(SAMPLES.empty).alt).toContain('The left pan is empty');
    expect(captionsFor(SAMPLES.empty).alt).toContain('Ammit sleeps');
    expect(captionsFor(SAMPLES.grave).alt).toContain('Ammit snaps her jaws');
  });
});
