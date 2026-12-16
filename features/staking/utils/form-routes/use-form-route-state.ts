import { useEffect, useMemo } from 'react';

import { useEthUsd } from 'shared/hooks/use-eth-usd';

import type { FormRouting } from './routing';
import type { FormRouteSpec } from './types';
import { useRouteContext } from './use-route-context';
import { useRouteQuotes } from './use-route-quotes';
import { usePublicStatus } from './use-public-status';

type UseFormRouteStateArgs<S extends FormRouteSpec> = {
  routing: FormRouting<S>;
  /** keep it memoized */
  pair: S['pair'];
  amount: bigint | null;
  /**
   * new context data, or a read that works again after failing; not a poll
   * that read the same. Keep it memoized
   */
  onContextChange?: () => void;
};

export const useFormRouteState = <S extends FormRouteSpec>({
  routing,
  pair,
  amount,
  onContextChange,
}: UseFormRouteStateArgs<S>) => {
  const route = useMemo(() => routing.resolve(pair), [routing, pair]);
  const chainId = routing.chainOf(pair);
  const { context, maxAmount } = useRouteContext(routing, route, pair);
  // stable between renders: memoized pair, structurally shared data
  const { data, isError } = context;
  // a failed read leaves its data-unavailable error on the form: the read
  // that works again re-validates, even with the same data
  const readData = isError ? undefined : data;
  useEffect(() => {
    if (readData !== undefined) onContextChange?.();
  }, [readData, onContextChange]);
  const info = useMemo(
    () =>
      route && data !== undefined
        ? route.getInfo?.(data, pair, amount)
        : undefined,
    [route, data, pair, amount],
  );
  const blockedReason = route
    ? routing.blockedReasonOf(route, pair)
    : undefined;
  const { publicInfo } = usePublicStatus({ routing, route, pair });
  const entries = useMemo(
    () => (route ? [{ route, pair }] : []),
    [route, pair],
  );
  const [selected] = useRouteQuotes(routing, entries, amount);

  const isContextLoading = context.isLoading;
  const quote = selected?.quote;
  const amountInEth = routing.amountInEth(amount, quote);
  const { usdAmount: amountInUsd } = useEthUsd(amountInEth ?? 0n);

  return useMemo(
    () => ({
      routing,
      route,
      chainId,
      isContextLoading,
      maxAmount,
      info,
      /** why the route cannot run, whatever the wallet */
      blockedReason,
      publicInfo,
      quote,
      /** null while unknown (empty, no quote) */
      amountInEth,
      /** 0 while empty, undefined while loading */
      amountInUsd,
    }),
    [
      routing,
      route,
      chainId,
      isContextLoading,
      maxAmount,
      info,
      blockedReason,
      publicInfo,
      quote,
      amountInEth,
      amountInUsd,
    ],
  );
};

export type FormRouteState<S extends FormRouteSpec> = ReturnType<
  typeof useFormRouteState<S>
>;
