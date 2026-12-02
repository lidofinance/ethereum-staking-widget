import { useEffect } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { isSupportedL2Chain } from 'consts/chains';
import { useWithdrawalDex } from 'features/dex-withdrawals';
import { useDappStatus } from 'modules/web3';

import type { WithdrawalFormInputValues } from './types';

/** the mode follows the chain: the DEX on an L2 it swaps on, the queue
 * elsewhere; set on entry and every chain switch, the user can change it */
export const useModeFollowsChain = ({
  setValue,
}: UseFormReturn<WithdrawalFormInputValues>) => {
  const { isAvailable: isDexAvailable } = useWithdrawalDex();
  const { chainId } = useDappStatus();
  const isDexDefault = isDexAvailable && isSupportedL2Chain(chainId);

  useEffect(() => {
    setValue('mode', isDexDefault ? 'dex' : 'lido');
  }, [isDexDefault, chainId, setValue]);
};
