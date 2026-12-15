import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { CARD_FONTS } from './papyrus/card-fonts.generated';

export const CARD_CONTENT_TYPE = 'image/jpeg';

let fontFiles: string[] | undefined;

/**
 * The renderer takes fonts as paths, not as bytes. The typefaces travel inside
 * the code, so they are written out once per server process, to a folder that
 * is always writable.
 */
function fonts(): string[] {
  if (!fontFiles) {
    const folder = mkdtempSync(join(tmpdir(), 'papyrus-fonts-'));
    fontFiles = CARD_FONTS.map((font, i) => {
      const file = join(folder, `${i}.ttf`);
      writeFileSync(file, Buffer.from(font, 'base64'));
      return file;
    });
  }
  return fontFiles;
}

/**
 * Turns a share card into a JPEG. Sites that show link previews take
 * photographs only: no SVG, no animation.
 *
 * JPEG, not PNG, because of the paper. Its grain is noise, which PNG has to
 * store dot by dot: over a megabyte a card, against a tenth of that here.
 */
export async function jpegFrom(card: string): Promise<Uint8Array<ArrayBuffer>> {
  const drawn = new Resvg(card, {
    font: { fontFiles: fonts(), loadSystemFonts: false, defaultFontFamily: 'IM FELL English' },
  }).render();
  const jpeg = await sharp(drawn.pixels, { raw: { width: drawn.width, height: drawn.height, channels: 4 } })
    .jpeg({ quality: 84 })
    .toBuffer();
  return new Uint8Array(jpeg);
}
