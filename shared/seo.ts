import { lendRouteMeta } from '../features/lend/seo';

/**
 * Per-route SEO head data — framework-agnostic, pure data + serializers.
 *
 * Single source of truth for `<title>`, `<meta name="description">`, and the
 * `og:*` / `twitter:*` link-unfurl block (values from the deleted
 * `pages/_document.tsx`). Consumed at build time by the head-only prerender
 * (`scripts/prerender.ts` via vite-prerender-plugin) so each route's static
 * HTML carries its own head for crawlers that do not run JS.
 *
 * Imports nothing from the app on purpose (only pure-data modules, via
 * RELATIVE paths — this module also loads inside vite.config.ts, where
 * tsconfig aliases are unavailable): the prerender stays a pure data
 * pipeline, wallet SDKs never load at build time.
 */
export interface PageMetaInput {
  title?: string;
  description?: string;
  /**
   * JSON-LD structured data for this route (schema.org). Serialized into a
   * `<script type="application/ld+json">` tag at the end of `<body>` by the
   * `prerenderedHtml` plugin in vite.config.ts. URL fields can use the
   * `__PUBLIC_ORIGIN__` placeholder; the same nginx `sub_filter` that
   * handles `og:image` substitutes it at response time.
   */
  jsonLd?: Record<string, unknown>;
}

/** A single `<head>` tag in a transport-neutral shape. `title` is special-cased. */
export type MetaTag =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string }
  | { rel: string; href: string };

// `__PUBLIC_ORIGIN__` is a build-time placeholder. nginx replaces it in
// served HTML/XML/TXT responses via `sub_filter` (see
// `infra/nginx/default.conf.template`) with `$SELF_ORIGIN` — the same env
// var that feeds `window.__env__.selfOrigin`. Substitution happens at
// response time because `/usr/share/nginx/html` is read-only in the pod.
// Keeps the "one image, many envs" model while still emitting absolute
// URLs for link-unfurl crawlers.
const PREVIEW_IMAGE = '__PUBLIC_ORIGIN__/lido-preview.png';
const TWITTER_SITE = '@lidofinance';

export const DEFAULT_TITLE = 'Stake with Lido | Lido';
export const NOT_FOUND_TITLE = 'Lido | Page Not Found';
export const DEFAULT_DESCRIPTION =
  'Liquid staking with Lido. Stake Ether with Lido to get daily rewards ' +
  'while keeping full control of your staked tokens. Start receiving ' +
  'rewards in just a few clicks.';
export const SWAP_DESCRIPTION =
  'Swap tokens on Ethereum, Base and Arbitrum through CoW Protocol, ' +
  'including stETH and wstETH.';

/**
 * Build the per-route head tags. `path` (e.g. `'/stake/wrap'`) drives the
 * `<link rel="canonical">`; pass `undefined` to skip it (IPFS build).
 */
export const pageMeta = (
  path: string | undefined,
  {
    title = DEFAULT_TITLE,
    description = DEFAULT_DESCRIPTION,
  }: PageMetaInput = {},
): MetaTag[] => {
  const tags: MetaTag[] = [
    { title },
    { name: 'description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: PREVIEW_IMAGE },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image:src', content: PREVIEW_IMAGE },
    { name: 'twitter:site', content: TWITTER_SITE },
  ];
  if (path) {
    tags.push({ rel: 'canonical', href: `__PUBLIC_ORIGIN__${path}` });
  }
  return tags;
};

// ---- Route → meta map: the prerender route list + per-page head ----

// legacy vaults are closed for deposits: their deposit page redirects
export const EARN_VAULT_ACTIONS = {
  eth: ['deposit', 'withdraw'],
  usd: ['deposit', 'withdraw'],
  ggv: ['withdraw'],
  dvv: ['withdraw'],
  strategy: ['withdraw'],
} as const;

const earnRouteMeta = (): Record<string, PageMetaInput> => {
  const out: Record<string, PageMetaInput> = {};
  for (const [vault, actions] of Object.entries(EARN_VAULT_ACTIONS)) {
    for (const action of actions) {
      const label = vault.toUpperCase();
      out[`/earn/${vault}/${action}`] = {
        title: `${label} ${action} | Earn | Lido`,
        description: `${label} vault ${action} on Lido`,
      };
    }
  }
  return out;
};

/**
 * Routes prerendered for SEO and their per-page meta: the non-redirect pages
 * of `app/router.tsx`. Titles and descriptions match what the route
 * components set through Helmet (they own the runtime `<title>`).
 */
export const ROUTE_META: Record<string, PageMetaInput> = {
  '/': {
    // Title / description fall back to DEFAULT_* — the home page IS the
    // canonical description.
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Lido',
      url: '__PUBLIC_ORIGIN__/',
      logo: '__PUBLIC_ORIGIN__/lido-preview.png',
      sameAs: ['https://twitter.com/lidofinance', 'https://lido.fi'],
    },
  },
  '/stake/withdraw': {
    title: 'Withdraw | Lido',
    description:
      'Request stETH or wstETH withdrawal to ETH from the Lido protocol, ' +
      'or claim ETH from completed requests.',
  },
  '/stake/wrap': {
    title: 'Wrap | Lido',
    description:
      'Wrap stETH into wstETH — the non-rebasing variant of Lido’s ' +
      'liquid staking token, used across DeFi integrations.',
  },
  '/stake/rewards': {
    title: 'Reward History | Lido',
    description:
      'Keep track of your daily Ethereum staking rewards using our stETH ' +
      'reward tracker. View stETH balances, historical rewards and transfers.',
  },
  '/swap': {
    title: 'Swap | Lido',
    description: SWAP_DESCRIPTION,
  },
  '/earn': {
    title: 'Lido Earn | Lido',
    description:
      'Deploy ETH and USD stablecoins into DeFi vaults for on-chain yield ' +
      "through the world's leading protocols.",
  },
  '/portfolio': {
    title: 'Portfolio | Lido',
    description: 'Track your Lido positions and other holdings in one place.',
  },
  ...earnRouteMeta(),
  ...lendRouteMeta,
};

// ---- Serializers ----

const escapeAttr = (value: string): string => {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

/**
 * Build a `sitemap.xml` string from `ROUTE_META`. URLs use the
 * `__PUBLIC_ORIGIN__` placeholder — nginx rewrites them per env at
 * response time (sub_filter_types includes xml).
 */
export const sitemapXml = (): string => {
  const urls = Object.keys(ROUTE_META)
    .sort()
    .map((path) => `  <url><loc>__PUBLIC_ORIGIN__${path}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
};

const toLlmsLink = (path: string) => {
  const { title = DEFAULT_TITLE, description = DEFAULT_DESCRIPTION } =
    ROUTE_META[path] ?? {};
  // the section heading carries the rest: "ETH deposit | Earn | Lido" → "ETH deposit"
  const name = title.split(' | ')[0];
  return `- [${name}](__PUBLIC_ORIGIN__${path}): ${description}`;
};

const isLegacyVaultPath = (path: string) =>
  Object.entries(EARN_VAULT_ACTIONS).some(
    ([vault, actions]) =>
      !(actions as readonly string[]).includes('deposit') &&
      path.startsWith(`/earn/${vault}/`),
  );

const isStakingPath = (path: string) =>
  path === '/' || path.startsWith('/stake/');
const isEarnPath = (path: string) => path.startsWith('/earn');

const llmsSection = (title: string, paths: string[]) =>
  `## ${title}\n\n${paths.map(toLlmsLink).join('\n')}`;

/**
 * Build `llms.txt` (llmstxt.org) from `ROUTE_META`: what the app is, then
 * its pages. Withdraw-only legacy vaults go under "Optional". URLs use the
 * same `__PUBLIC_ORIGIN__` placeholder as the sitemap.
 */
export const llmsTxt = (): string => {
  const paths = Object.keys(ROUTE_META);

  return `# Lido

> Lido is a liquid staking protocol for Ethereum. This app stakes ETH for stETH, wraps stETH into wstETH, withdraws stETH and wstETH back to ETH, and deposits into DeFi vaults through Lido Earn.

Every transaction is signed in the user's own wallet: the app never holds funds. Check contract addresses against the Lido documentation before interacting.

${llmsSection('Staking', paths.filter(isStakingPath))}

${llmsSection(
  'Earn',
  paths.filter((path) => isEarnPath(path) && !isLegacyVaultPath(path)),
)}

${llmsSection(
  'More',
  paths.filter((path) => !isStakingPath(path) && !isEarnPath(path)),
)}

## Docs

- [Lido documentation](https://docs.lido.fi): the protocol, stETH and wstETH, integrations
- [Deployed contracts](https://docs.lido.fi/deployed-contracts): official contract addresses on every network
- [Help center](https://help.lido.fi): answers to common questions

${llmsSection('Optional', paths.filter(isLegacyVaultPath))}
`;
};

/**
 * Serialize meta tags to an HTML string for static injection (the `title`
 * tag is excluded — callers set `<title>` separately). Used by the IPFS
 * build's `transformIndexHtml` defaults.
 */
export const metaTagsToHtml = (tags: MetaTag[]): string => {
  return tags
    .filter(
      (tag): tag is Exclude<MetaTag, { title: string }> => !('title' in tag),
    )
    .map((tag) => {
      if ('rel' in tag) {
        return `<link rel="${tag.rel}" href="${escapeAttr(tag.href)}" />`;
      }
      if ('name' in tag) {
        return `<meta name="${tag.name}" content="${escapeAttr(tag.content)}" />`;
      }
      return `<meta property="${tag.property}" content="${escapeAttr(tag.content)}" />`;
    })
    .join('\n    ');
};
