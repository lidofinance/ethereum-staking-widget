import { useMemo } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';

import { amountSchema, type AmountCheck } from '../validation';

import type { FormRouting } from './routing';
import type { FormRoute, FormRouteSpec } from './types';

/** the first failing check; an empty amount passes the per-amount ones */
export const statusNotice = (
  checks: readonly AmountCheck[],
  amount: bigint | null,
) => {
  const result = amountSchema(...checks).safeParse(amount ?? 0n);
  return result.success ? undefined : result.error.issues[0]?.message;
};

type UsePublicStatusArgs<S extends FormRouteSpec> = {
  routing: FormRouting<S>;
  route: FormRoute<S> | null;
  pair: S['pair'];
  amount: bigint | null;
};

/** the route's public status: its facts, and without a wallet its notice */
export const usePublicStatus = <S extends FormRouteSpec>({
  routing,
  route,
  pair,
  amount,
}: UsePublicStatusArgs<S>) => {
  const options = route ? routing.publicStatusQueryOptions(route, pair) : null;
  const { data: status } = useQuery({
    ...options,
    queryKey: options?.queryKey ?? ['form-route-public-status', null],
    queryFn: options?.queryFn ?? skipToken,
  });

  // a disabled query keeps its last data: a blocked route has no status
  const isEnabled = !!options?.enabled;
  const publicInfo = useMemo(
    () =>
      route && isEnabled && status !== undefined
        ? route.getPublicInfo?.(status)
        : undefined,
    [route, isEnabled, status],
  );
  // with a wallet, validation says it
  const checks =
    route && isEnabled && status !== undefined && !routing.hasWallet
      ? route.getStatusChecks?.(status, routing.getPublicDeps(pair))
      : undefined;
  const publicNotice = checks ? statusNotice(checks, amount) : undefined;

  return { publicInfo, publicNotice };
};
