import { skipToken, useQuery } from '@tanstack/react-query';

import { TOKENS } from 'consts/tokens';
import { useDappStatus, useStETHByWstETH } from 'modules/web3';
import { mellowMetaVaultsKeys } from 'modules/mellow-meta-vaults/query-keys';
import { useDebouncedValue } from 'shared/hooks/useDebouncedValue';
import { useEthUsd } from 'shared/hooks/use-eth-usd';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';

import { readDepositQuote, type VaultQuote } from '../utils/quote';

import type {
  CollectorContract,
  DepositQueueContract,
} from '../types/contracts';

type UsePreviewDepositArgs<DepositToken extends string> = {
  depositQueue: DepositQueueContract;
  collector: CollectorContract;
  amount?: bigint | null;
  token?: DepositToken;
};

export const usePreviewDeposit = <DepositToken extends string>({
  depositQueue,
  collector,
  amount,
  token,
}: UsePreviewDepositArgs<DepositToken>) => {
  const { isDappActive, address: userAddress } = useDappStatus();

  const isEnabled = isDappActive && amount != null;

  const debouncedAmount = useDebouncedValue(amount, 500);
  const isDebounced = isEnabled && amount !== debouncedAmount;

  const query = useQuery({
    queryKey: userAddress
      ? mellowMetaVaultsKeys.previewDeposit({
          collector: collector.address,
          depositQueue: depositQueue.address,
          account: userAddress,
          amount: isEnabled ? debouncedAmount?.toString() : null,
          token: isEnabled ? token : null,
        })
      : mellowMetaVaultsKeys.previewDeposit.all,
    enabled: isEnabled,
    queryFn: userAddress
      ? async (): Promise<VaultQuote> => {
          if (!debouncedAmount) return { amountIn: 0n, amountOut: 0n };

          return readDepositQuote({
            collector,
            depositQueue,
            amount: debouncedAmount,
            account: userAddress,
          });
        }
      : skipToken,
  });

  // Ensure that the token is lowercase to match TOKENS
  const tokenLowercase = token?.toLowerCase();
  const isWstEth = tokenLowercase === TOKENS.wsteth;

  const wstethUsdQuery = useWstethUsd(debouncedAmount ?? 0n);
  const ethUsdQuery = useEthUsd(debouncedAmount ?? 0n);
  const usdQuery = isWstEth ? wstethUsdQuery : ethUsdQuery;

  const { data: stethByWsteth } = useStETHByWstETH(debouncedAmount);
  const eth = isWstEth ? stethByWsteth : (debouncedAmount ?? 0n);

  return {
    isLoading: isDebounced || query.isLoading || usdQuery?.isLoading,
    data: {
      shares: query.data?.amountOut,
      eth,
      usd: usdQuery.usdAmount,
    },
    // the displayed quote and its refetch: a deposit is held to it
    quote: query.data,
    refetchQuote: query.refetch,
  };
};
