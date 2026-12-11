import { pageMeta, ROUTE_META, type MetaTag } from '../shared/seo';
import { renderBodyHtml } from './prerender-body';

/**
 * Prerender entry for `vite-prerender-plugin`: each route's `<head>` and
 * its static text for `#root` (see `renderBodyHtml`).
 *
 * The body is never hydrated: the client mounts via `createRoot` and
 * replaces it, so there is nothing to mismatch.
 *
 * App code is imported only inside `renderBodyHtml`, and only the FAQ
 * question lists: the build never loads wallet SDKs or touches `window`.
 */

interface PrerenderData {
  url: string;
}

interface HeadElement {
  type: string;
  props: Record<string, string>;
}

interface PrerenderResult {
  html: string;
  links: Set<string>;
  head: {
    lang: string;
    title?: string;
    elements: Set<HeadElement>;
  };
}

const ROUTES = Object.keys(ROUTE_META);

const normalizePath = (url: string): string => {
  const path = url.startsWith('http')
    ? new URL(url).pathname
    : url.split('?')[0];
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
};

const toHeadElements = (tags: MetaTag[]): Set<HeadElement> => {
  const elements = new Set<HeadElement>();
  for (const tag of tags) {
    if ('title' in tag) continue; // title is set via head.title, not an element
    if ('rel' in tag) {
      elements.add({ type: 'link', props: { rel: tag.rel, href: tag.href } });
      continue;
    }
    elements.add({
      type: 'meta',
      props:
        'name' in tag
          ? { name: tag.name, content: tag.content }
          : { property: tag.property, content: tag.content },
    });
  }
  return elements;
};

export const prerender = async (
  data: PrerenderData,
): Promise<PrerenderResult> => {
  const path = normalizePath(data.url);
  const meta = ROUTE_META[path] ?? {};
  const tags = pageMeta(path, meta);
  const title = tags.find(
    (tag): tag is { title: string } => 'title' in tag,
  )?.title;
  const description = tags.find(
    (tag): tag is { name: string; content: string } =>
      'name' in tag && tag.name === 'description',
  )?.content;
  if (!title || !description) {
    throw new Error(`prerender: ${path} has no title or description`);
  }

  // The body is static text for crawlers; the app replaces it on mount.
  // Enqueue the full route set on every call (the plugin dedupes): the
  // plugin cannot crawl links out of this body, the list is driven here.
  return {
    html: await renderBodyHtml(path, {
      heading: title.replace(/ \| Lido$/, ''),
      description,
    }),
    links: new Set(ROUTES),
    head: {
      lang: 'en',
      title,
      elements: toHeadElements(tags),
    },
  };
};
