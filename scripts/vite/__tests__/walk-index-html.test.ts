import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { NOT_FOUND_PAGE_FILE, walkPageHtml } from '../walk-index-html';

let dir: string;

const touch = async (relativePath: string) => {
  const path = join(dir, relativePath);
  await mkdir(join(path, '..'), { recursive: true });
  await writeFile(path, '<html></html>');
};

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'walk-page-html-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('walkPageHtml', () => {
  it('returns every index.html and the root 404 page', async () => {
    await touch('index.html');
    await touch('stake/withdraw/index.html');
    await touch(NOT_FOUND_PAGE_FILE);
    await touch('assets/app.js');

    const pages = await walkPageHtml(dir);

    expect([...pages].sort()).toEqual(
      [
        `${dir}/index.html`,
        `${dir}/stake/withdraw/index.html`,
        `${dir}/${NOT_FOUND_PAGE_FILE}`,
      ].sort(),
    );
  });

  it('returns only index files when there is no 404 page', async () => {
    await touch('index.html');
    await touch('wrap/index.html');

    const pages = await walkPageHtml(dir);

    expect([...pages].sort()).toEqual(
      [`${dir}/index.html`, `${dir}/wrap/index.html`].sort(),
    );
  });

  it('ignores a 404 page that is not at the root', async () => {
    await touch('index.html');
    await touch(`nested/${NOT_FOUND_PAGE_FILE}`);

    expect(await walkPageHtml(dir)).toEqual([`${dir}/index.html`]);
  });
});
