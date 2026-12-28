import { useQuery } from '@tanstack/react-query';

import { TOKENS, type Token } from 'consts/tokens';
import { useDappStatus } from 'modules/web3';
import { publicQueryOptions } from 'modules/query';
import { mellowMetaVaultsKeys } from 'modules/mellow-meta-vaults/query-keys';
import { useDebouncedValue } from 'shared/hooks/useDebouncedValue';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';

import { readWithdrawQuote, type VaultQuote } from '../utils/quote';

import type {
  AsyncRedeemQueueContract,
  CollectorContract,
} from '../types/contracts';

type UsePreviewWithdrawArgs = {
  redeemQueue: AsyncRedeemQueueContract;
  redeemQueueToken: Token;
  collector: CollectorContract;
  shares: bigint | null | undefined;
};

export const usePreviewWithdraw = ({
  redeemQueue,
  redeemQueueToken,
  collector,
  shares,
}: UsePreviewWithdrawArgs) => {
  const { isDappActive } = useDappStatus();

  const isEnabled = isDappActive && shares != null;

  const debouncedShares = useDebouncedValue(shares, 500);
  const isDebounced = isEnabled && shares !== debouncedShares;

  const query = useQuery({
    ...publicQueryOptions({
      queryKey: mellowMetaVaultsKeys.previewWithdraw({
        collector: collector.address,
        redeemQueue: redeemQueue.address,
        amount: isEnabled ? debouncedShares?.toString() : null,
      }),
      queryFn: async (): Promise<VaultQuote> => {
        if (!debouncedShares) return { amountIn: 0n, amountOut: 0n };

        return readWithdrawQuote({
          collector,
          redeemQueue,
          shares: debouncedShares,
        });
      },
    }),
    enabled: isEnabled,
  });

  // Actual if redeeming wstETH
  const wstethUsdQuery = useWstethUsd(query.data?.amountOut ?? 0n);

  const usd =
    redeemQueueToken === TOKENS.wsteth ? wstethUsdQuery.usdAmount : undefined;

  return {
    isLoading: isDebounced || query.isLoading || wstethUsdQuery.isLoading,
    data: {
      assets: query.data?.amountOut,
      usd,
    },
    // the displayed quote and its refetch: a withdrawal is held to it
    quote: query.data,
    refetchQuote: query.refetch,
  };
};
