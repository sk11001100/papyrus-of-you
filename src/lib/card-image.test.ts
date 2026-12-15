import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { CARD_CONTENT_TYPE, jpegFrom } from './card-image';
import { renderLostScroll } from './papyrus/lost';
import { SAMPLE_DATE, SAMPLES } from './papyrus/samples';
import { renderScroll } from './papyrus/scroll';

describe('jpegFrom', () => {
  it('turns a share card into a JPEG of the size link previews want', async () => {
    const jpeg = await jpegFrom(renderScroll(SAMPLES.grave, { now: SAMPLE_DATE }).card);
    const facts = await sharp(jpeg).metadata();
    expect(CARD_CONTENT_TYPE).toBe('image/jpeg');
    expect(facts).toMatchObject({ format: 'jpeg', width: 1200, height: 630 });
    // Small enough for the chat apps that skip large previews.
    expect(jpeg.length).toBeLessThan(300_000);
  });

  it('draws papyrus in the middle and the dark wall at the sides', async () => {
    const jpeg = await jpegFrom(renderLostScroll('not_found', 'ani').card);
    const { data, info } = await sharp(jpeg).raw().toBuffer({ resolveWithObject: true });
    const brightnessAt = (x: number, y: number) => {
      const at = (y * info.width + x) * info.channels;
      return (data[at]! + data[at + 1]! + data[at + 2]!) / 3;
    };
    expect(brightnessAt(600, 40)).toBeGreaterThan(150);
    expect(brightnessAt(2, 315)).toBeLessThan(40);
  });

  it('letters the name: a card with a name has more ink at its head than one without', async () => {
    const card = renderScroll(SAMPLES.long, { now: SAMPLE_DATE }).card;
    const blank = card.replace(/<text[^>]*class="f-k"[^>]*>.*?<\/text>/, '');
    expect(blank).not.toBe(card);
    const inkAtHead = async (svg: string) => {
      const strip = await sharp(await jpegFrom(svg))
        .extract({ left: 250, top: 70, width: 700, height: 50 })
        .greyscale()
        .raw()
        .toBuffer();
      return strip.reduce((dark, value) => dark + (value < 90 ? 1 : 0), 0);
    };
    expect(await inkAtHead(card)).toBeGreaterThan((await inkAtHead(blank)) + 1500);
  });
});
