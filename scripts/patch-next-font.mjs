/**
 * Runs before `next build`. Google Fonts sometimes serves font addresses without a file ending. next/font (15.5)
 * reads the type from that ending only, so it crashes: "Cannot read properties of null (reading '1')" in fonts-ja.ts
 * (Railway builds, Nov and 8 Dec 2026). This reads the type from the file itself when the address has none; anything
 * that isn't a woff2 or woff still stops the build. Remove once next/font handles such addresses.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const next = dirname(createRequire(join(process.cwd(), 'package.json')).resolve('next/package.json'));
const file = join(next, 'dist/compiled/@next/font/dist/google/loader.js');
const OLD = 'const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];';
const NEW = "const ext = (/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl) || [, { wOF2: 'woff2', wOFF: 'woff' }[fontFileBuffer.toString('latin1', 0, 4)]])[1];\n"
  + "            if (!ext) (0, next_font_error_1.nextFontError)(`Unknown font file from Google Fonts: ${googleFontFileUrl}`);";

const code = readFileSync(file, 'utf8');
if (code.includes(NEW)) console.log('next/font: already patched');
else if (code.split(OLD).length === 2) { writeFileSync(file, code.replace(OLD, () => NEW)); console.log('next/font: patched'); }
else console.warn('next/font: code changed, patch skipped. Check whether scripts/patch-next-font.mjs is still needed.');
