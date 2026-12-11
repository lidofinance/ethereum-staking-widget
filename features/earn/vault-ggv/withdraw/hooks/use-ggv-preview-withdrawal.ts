import { useDappStatus } from 'modules/web3';

import { useDebouncedValue } from 'shared/hooks';
import { useEthUsd } from 'shared/hooks/use-eth-usd';

import { useGGVAvailable } from '../../hooks/use-ggv-available';
import { getGGVAssetsOut } from '../../utils';
import { useGGVWithdrawForm } from '../form-context';

import type { GGVWithdrawalFormValues } from '../types';

export const useGGVPreviewWithdrawal = (
  amount?: GGVWithdrawalFormValues['amount'],
) => {
  const { isDappActive } = useDappStatus();
  const { bulkRate, shareDecimals, reason } = useGGVWithdrawForm();
  const { isGGVAvailable } = useGGVAvailable();

  const isEnabled = isDappActive && isGGVAvailable && amount != null;

  const debouncedAmount = useDebouncedValue(amount, 500);
  const isDebounced = isEnabled && amount !== debouncedAmount;

  // WETH by the accountant rate, same math as the Teller
  const assets =
    isEnabled && bulkRate != null && shareDecimals != null
      ? getGGVAssetsOut(debouncedAmount ?? 0n, bulkRate, shareDecimals)
      : undefined;

  const ethUsdQuery = useEthUsd(assets);

  return {
    isLoading:
      isDebounced ||
      // Null rate means the accountant is paused. Then there is no preview.
      // A failed state read gives no rate too. Do not wait for it.
      (isEnabled && bulkRate === undefined && reason !== 'state-unavailable') ||
      ethUsdQuery.isLoading,
    data: {
      assets,
      usd: ethUsdQuery.usdAmount,
    },
  };
};
