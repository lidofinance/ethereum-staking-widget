import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

import { compressAssets } from '../compress-assets.mjs';

describe('compressAssets', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'compress-assets-'));
    mkdirSync(join(directory, 'assets'));
  });

  afterEach(() => rmSync(directory, { recursive: true }));

  const write = (file: string) =>
    writeFileSync(join(directory, file), `content of ${file}`);

  it('writes a .gz next to scripts, styles and SVGs in any folder', () => {
    const files = ['root.js', 'assets/app.css', 'assets/icon.svg'];
    files.forEach(write);

    expect(compressAssets(directory)).toBe(files.length);
    for (const file of files) {
      const compressed = readFileSync(join(directory, `${file}.gz`));
      expect(gunzipSync(compressed).toString()).toBe(`content of ${file}`);
    }
  });

  it('leaves files that nginx edits per response, and source maps, plain', () => {
    const files = [
      'index.html',
      'robots.txt',
      'sitemap.xml',
      'assets/a.js.map',
    ];
    files.forEach(write);

    expect(compressAssets(directory)).toBe(0);
    for (const file of files) {
      expect(existsSync(join(directory, `${file}.gz`)), file).toBe(false);
    }
  });
});
