import invariant from 'tiny-invariant';
import { config } from 'config';

import { ManifestSchema, type ManifestKey } from './validate';

import {
  getDisabledProducts,
  getHomePath,
  parseProductsUrlState,
} from './products';
import { isRouteDisabled } from './disabled-path';
import type { Manifest, ManifestEntry } from './types';

import FallbackLocalManifest from 'REMOTE_CONFIG_MANIFEST.json';

export const getManifestKey = (
  defaultChain: number,
  manifestOverride?: string,
): ManifestKey =>
  (`${defaultChain}` +
    (typeof manifestOverride === 'string'
      ? `-${manifestOverride}`
      : '')) as ManifestKey;

// The one place the deployment's entry key is derived from config. Server
// admission, page props and the browser query must all read the same entry,
// base (`1`) or override (`1-staging`), or they disagree on policy.
export const getConfiguredManifestKey = (): ManifestKey =>
  getManifestKey(config.defaultChain, config.manifestOverride);

export const getLocalFallbackManifest = () => {
  const fallbackParsing = ManifestSchema.safeParse(FallbackLocalManifest);
  invariant(
    fallbackParsing.success,
    `Local fallback manifest is invalid: ${fallbackParsing.error?.message}`,
  );
  return fallbackParsing.data;
};

// https://nextjs.org/docs/messages/gsp-redirect-during-prerender
const isStaticBuild = () => process.env.npm_lifecycle_event === 'build';

export const shouldRedirectToRoot = (
  currentPath: string,
  manifest: Manifest | null,
): boolean => {
  const entryConfig = manifest?.[getConfiguredManifestKey()]?.config;
  const isDisabled = !!entryConfig && isRouteDisabled(currentPath, entryConfig);

  return isDisabled && !isStaticBuild();
};

// the server sees no URL params: every product in its default order
const SERVER_PRODUCTS = parseProductsUrlState([]);

/**
 * Where a staking page goes while staking is off remotely: the first product
 * left; null to stay (staking on, or nothing else to go to)
 */
export const getStakingRedirect = ({
  config,
}: ManifestEntry): string | null => {
  if (isStaticBuild()) return null;
  const disabled = getDisabledProducts(SERVER_PRODUCTS, config, {
    earn: false,
    swap: false,
    portfolio: false,
    lend: false,
  });
  if (!disabled.stake) return null;
  return getHomePath(SERVER_PRODUCTS, {
    products: {
      ...config.products,
      stake: { ...config.products.stake, disabled: true },
    },
  });
};
