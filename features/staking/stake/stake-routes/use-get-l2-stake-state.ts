import { useCallback } from 'react';
import { parseEther } from 'viem';

import { useConfig } from 'config';
import type { CHAIN_ID } from 'consts/chains';
import { getPrettyChainName } from 'modules/web3';

import { errorTexts, useIsLedgerLiveL2Blocked } from '../../utils';

import type { L2StakeState } from './types';

/**
 * Fast stake state of a chain: off with a reason (remote config, or Ledger
 * Live without the L2 flag), and the pool liquidity target
 */
export const useGetL2StakeState = () => {
  const l2Stake = useConfig().externalConfig.products.stake.staking.l2;
  const isLedgerLiveL2Blocked = useIsLedgerLiveL2Blocked();

  return useCallback(
    (chainId: number): L2StakeState => {
      const chainState =
        l2Stake.perChain[chainId as CHAIN_ID] ?? l2Stake.common;
      const chain = getPrettyChainName(chainId);

      let unavailableReason: string | null = null;
      if (chainState.enabled === false) {
        unavailableReason =
          chainState.disableReason ??
          errorTexts.stake.form.chainUnavailable(chain);
      }
      if (isLedgerLiveL2Blocked) {
        unavailableReason = errorTexts.stake.form.ledgerLiveUnavailable(chain);
      }

      let liquidityTargetEth: bigint | undefined;
      try {
        liquidityTargetEth = parseEther(chainState.liquidityTarget.toFixed(18));
      } catch {
        liquidityTargetEth = undefined;
      }

      return { unavailableReason, liquidityTargetEth };
    },
    [l2Stake, isLedgerLiveL2Blocked],
  );
};
