import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { config } from 'config';
import { STRATEGY_MANIFEST } from 'consts/react-query-strategies';
import { REMOTE_CONFIG_MANIFEST_URL } from 'consts/external-links';
import { API_ROUTES } from 'consts/api';
import { standardFetcher } from 'utils/standardFetcher';
import { useEarnRuntimeState } from 'features/earn/shared/hooks/use-earn-state';
import { useAppFlag } from 'providers/app-flag';

import { useFallbackManifestEntry } from './frontend-fallback';
import { getQaMockManifestEntry } from './qa-mock';
import { ManifestSchema } from './validate';
import { getConfiguredManifestKey } from './utils';
import { applyDisabledProducts, getDisabledProducts } from './products';
import { useProductsUrlState } from './use-products-url-state';
import type { ExternalConfig, ManifestEntry } from './types';

// Own api in web builds (it reads the file or github itself); IPFS has no backend
const getManifestUrl = (): string => {
  if (config.ipfsMode) {
    return REMOTE_CONFIG_MANIFEST_URL;
  }

  const BASE_URL = typeof window === 'undefined' ? '' : window.location.origin;

  return `${BASE_URL}${config.basePath ?? ''}/${API_ROUTES.CONFIG_MANIFEST}`;
};

export const useExternalConfigContext = (
  prefetchedManifest: unknown | undefined,
): ExternalConfig => {
  const { isEarnDisabledByRuntimeContext } = useEarnRuntimeState();
  const productsUrlState = useProductsUrlState();
  // useIsLedgerLive without the connector check: Wagmi is not mounted here yet
  const isLedgerLive = useAppFlag() === 'ledger-live';
  const [searchParams] = useSearchParams();
  const isLedgerLaunch = searchParams.get('app') === 'ledger-live';

  const manifestKey = getConfiguredManifestKey();
  const fallbackData = useFallbackManifestEntry(
    prefetchedManifest,
    manifestKey,
  );

  const manifestUrl = getManifestUrl();

  const queryResult = useQuery<ManifestEntry>({
    queryKey: ['external-config', { manifestKey, manifestUrl }],
    ...STRATEGY_MANIFEST,
    enabled: !!config.defaultChain,
    queryFn: async () => {
      try {
        const result = await standardFetcher<Record<string, any>>(manifestUrl, {
          headers: { Accept: 'application/json' },
        });

        const parseResult = ManifestSchema.safeParse(result);

        if (parseResult.success) {
          const entry = parseResult.data[manifestKey];
          if (entry) return entry;
        }

        throw new Error(
          `[useExternalConfig] received invalid manifest ${
            parseResult.success
              ? `entry ${manifestKey} is missing`
              : parseResult.error.message
          }`,
          result,
        );
      } catch (err) {
        console.warn(
          '[useExternalConfigContext] while fetching external config:',
          err,
        );
        // This line is necessary so that useQuery can handle the error and return undefined
        throw err;
      }
    },
  });

  return useMemo(() => {
    // QA overlay wins over fetched data; runtime overrides below (earn
    // disable) still apply on top of it. Read once per mount — changes
    // require a reload, same contract as the other QA mocks.
    const qaEntry = getQaMockManifestEntry();
    const { config: sourceConfig, ...rest } =
      qaEntry ?? queryResult.data ?? fallbackData;

    // A failed refetch retains prior data. SSI and QA can also carry a valid policy.
    const { products } = sourceConfig;
    const allowInternalPolicy =
      queryResult.isSuccess &&
      queryResult.data &&
      !qaEntry &&
      !config.ipfsMode &&
      !isLedgerLaunch &&
      !isLedgerLive &&
      productsUrlState.products.lend.enabled &&
      !products.lend.disabled;
    const cleanConfig =
      products.lend.internal && !allowInternalPolicy
        ? {
            ...sourceConfig,
            products: {
              ...products,
              lend: { ...products.lend, internal: undefined },
            },
          }
        : sourceConfig;

    // Products off by URL params or at runtime (Earn, Swap, Portfolio by Ledger Live) are
    // written into `products`, so Navigation and the route guard handle them like remotely
    // disabled ones
    // TODO: replace Earn logic with useEarnState hook, which is a single source of truth for Earn state.
    // Current blocker: the Navigation component (navigation.tsx) uses external config to disable pages,
    // we don't want to couple it with specific Earn state logic.
    const disabledProducts = getDisabledProducts(
      productsUrlState,
      cleanConfig,
      {
        // IPFS build has no /api: Earn and Swap pages are off there
        earn: isEarnDisabledByRuntimeContext || !!config.ipfsMode,
        swap: isLedgerLive || !!config.ipfsMode,
        // Portfolio needs /api routes
        portfolio: isLedgerLive || !!config.ipfsMode,
        lend: isLedgerLive,
      },
    );
    const overrideConfig = applyDisabledProducts(cleanConfig, disabledProducts);

    return { ...overrideConfig, ...rest, fetchMeta: queryResult };
  }, [
    queryResult,
    fallbackData,
    isEarnDisabledByRuntimeContext,
    isLedgerLive,
    isLedgerLaunch,
    productsUrlState,
  ]);
};
