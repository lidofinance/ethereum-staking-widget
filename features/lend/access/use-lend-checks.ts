import { useQuery } from '@tanstack/react-query';
import { isAddress, type Address } from 'viem';
import { z } from 'zod';

import { config } from 'config';
import { combineSignals } from 'utils/standardFetcher';
import { API_ROUTES, getApiPath } from 'consts/api';
import { GEO_AVAILABILITY } from 'consts/geo';
import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { VALIDATION_RESPONSE_SCHEMA } from 'shared/hooks/use-api-address-validation';

import type { VerifiedMarket } from 'modules/lend/verify-market';
import { lendKeys } from '../data/query-keys';
import { requiresRegionCheck } from './policy';

const checkOptions = {
  ...STRATEGY_LAZY,
  staleTime: 60_000,
  refetchInterval: 60_000,
  refetchOnMount: 'always',
  refetchOnWindowFocus: 'always',
  retry: false,
} as const;

const geoSchema = z.object({
  country: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .nullable(),
  availability: z.enum(GEO_AVAILABILITY),
});

const fetchCheck = async (url: string, signal: AbortSignal) => {
  const timeout = AbortSignal.timeout(15_000);
  const response = await fetch(url, {
    cache: 'no-store',
    signal: combineSignals([signal, timeout]),
  });
  if (
    !response.ok ||
    !response.headers
      .get('cache-control')
      ?.split(',')
      .some((value) => value.trim() === 'no-store')
  ) {
    throw new Error('Access check unavailable');
  }
  return response;
};

export const useLendRegion = (enabled: boolean) =>
  useQuery({
    ...checkOptions,
    queryKey: lendKeys.geo,
    enabled,
    queryFn: async ({ signal }) => {
      const response = await fetchCheck(
        `${getApiPath(API_ROUTES.GEO)}?fresh=1`,
        signal,
      );
      const { country, availability } = geoSchema.parse(await response.json());
      if (
        response.headers.get('x-geo-verified') !== '1' ||
        !country ||
        country === 'XX'
      )
        return null;
      return country !== 'US' && availability === GEO_AVAILABILITY.full;
    },
  });

export const useLendChecks = (
  verified: VerifiedMarket | undefined,
  account?: Address,
) => {
  const enabled =
    !config.ipfsMode &&
    !!verified &&
    verified.chainId === config.defaultChain &&
    verified.deployment === config.lendDeployment;
  const geoEnabled = enabled && requiresRegionCheck(verified.market.id);
  const region = useLendRegion(geoEnabled);
  const screeningEnabled =
    enabled &&
    config.addressApiValidationEnabled &&
    !!account &&
    isAddress(account);
  const screening = useQuery({
    ...checkOptions,
    queryKey: lendKeys.screening(account),
    enabled: screeningEnabled,
    queryFn: async ({ signal }) => {
      const response = await fetchCheck(
        `${getApiPath(API_ROUTES.VALIDATION)}?address=${account}&fresh=1`,
        signal,
      );
      const { isValid } = VALIDATION_RESPONSE_SCHEMA.parse(
        await response.json(),
      );
      return isValid &&
        response.headers.get('x-validation-source') === 'upstream'
        ? (account ?? null)
        : null;
    },
  });
  return {
    verifiedMarket: enabled ? verified.market.id : undefined,
    verifiedRegion:
      geoEnabled &&
      region.fetchStatus === 'idle' &&
      region.isSuccess &&
      !region.isStale &&
      region.data === true,
    screenedAccount:
      screeningEnabled &&
      screening.fetchStatus === 'idle' &&
      !screening.isStale &&
      screening.isSuccess
        ? screening.data
        : null,
  };
};
