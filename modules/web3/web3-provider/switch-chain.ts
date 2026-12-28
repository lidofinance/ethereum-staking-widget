import { useCallback } from 'react';
import { UserRejectedRequestError } from 'viem';
import { useSwitchChain as useWagmiSwitchChain } from 'wagmi';
import { toast } from '@lidofinance/lido-app-ui';

import { useConfig } from 'config';

import { CHAIN_SWITCH_TIMEOUT } from '../consts/chains';
// the concrete file, not the hooks barrel: that one leads back here
import { useIsLedgerLive, useIsSafeWallet } from '../hooks/use-is-wallet';

export class SwitchChainTimeoutError extends Error {
  constructor() {
    super('Switch chain timeout');
  }
}

export const useSwitchChain = () => {
  const isSafeWallet = useIsSafeWallet();
  const isLedgerLive = useIsLedgerLive();
  const { featureFlags } = useConfig().externalConfig;
  const { mutateAsync, reset, ...rest } = useWagmiSwitchChain({
    mutation: { retry: false },
  });
  const canSwitchChain = Boolean(
    !isSafeWallet && (!isLedgerLive || featureFlags.ledgerLiveL2),
  );

  const trySwitchChain = useCallback(
    async (chainId: number) => {
      try {
        const result = await Promise.race([
          mutateAsync({ chainId }),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new SwitchChainTimeoutError()),
              CHAIN_SWITCH_TIMEOUT,
            ),
          ),
        ]);
        return { success: true, chainId: result.id, reason: null, error: null };
      } catch (error) {
        // reset isPending even if mutation is stuck due to user inactivity or wallet not responding.
        // this clears UI state
        reset();
        const isTimeoutError = error instanceof SwitchChainTimeoutError;
        const isUserRejectedError = error instanceof UserRejectedRequestError;

        let reason = 'unknown';
        isTimeoutError && (reason = 'timeout');
        isUserRejectedError && (reason = 'user_rejected');

        // Toast only if error is something unknown
        if (!isTimeoutError && !isUserRejectedError) {
          toast(
            {
              title: 'Could not switch chain. Please check your wallet.',
              status: 'error',
            },
            { assertive: true },
          );
        }

        return {
          success: false,
          reason,
          error,
        };
      }
    },
    [mutateAsync, reset],
  );
  return { ...rest, trySwitchChain, canSwitchChain };
};
