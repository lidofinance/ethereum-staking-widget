// Writes a .gz next to every script, style and SVG of the web build, for
// `gzip_static` in infra/nginx/default.conf.template. HTML and the text files
// with the __PUBLIC_ORIGIN__ placeholder stay plain: nginx edits them per response.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { constants, gzipSync } from 'node:zlib';

const COMPRESSED_EXTENSION = /\.(js|css|svg)$/;

export const compressAssets = (directory) => {
  const files = readdirSync(directory, { recursive: true }).filter((file) =>
    COMPRESSED_EXTENSION.test(file),
  );
  for (const file of files) {
    const path = join(directory, file);
    writeFileSync(
      `${path}.gz`,
      gzipSync(readFileSync(path), { level: constants.Z_BEST_COMPRESSION }),
    );
  }
  return files.length;
};

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const count = compressAssets('dist');
  if (count === 0) throw new Error('compress-assets: no assets in dist');
  console.info(`compress-assets: ${count} files`);
}
