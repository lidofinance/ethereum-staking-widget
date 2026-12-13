import { access, readdir } from 'node:fs/promises';

// Page nginx serves for unknown URLs (infra/nginx/default.conf.template), web build only
export const NOT_FOUND_PAGE_FILE = '404.html';

/** Recursively collect every `index.html` under `dir` (post-build dist/). */
export const walkIndexHtml = async (dir: string): Promise<string[]> => {
  const out: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      out.push(...(await walkIndexHtml(path)));
    } else if (entry.name === 'index.html') {
      out.push(path);
    }
  }
  return out;
};

/** Every served page under `dir`: each `index.html` and the top-level `404.html` */
export const walkPageHtml = async (dir: string): Promise<string[]> => {
  const notFoundPage = `${dir}/${NOT_FOUND_PAGE_FILE}`;
  const hasNotFoundPage = await access(notFoundPage).then(
    () => true,
    () => false,
  );
  return [
    ...(await walkIndexHtml(dir)),
    ...(hasNotFoundPage ? [notFoundPage] : []),
  ];
};
