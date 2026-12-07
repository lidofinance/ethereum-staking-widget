import { useEffect } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';

import { useWithdrawalDex } from '../../withdrawal-dex';
import type { WithdrawalFormInputValues } from './types';

/** the DEX (instant swap) by default wherever it is on offer, the queue
 * elsewhere; set on entry, every chain switch and a manifest flip, the user
 * can change it */
export const useModeFollowsChain = ({
  setValue,
}: UseFormReturn<WithdrawalFormInputValues>) => {
  const { isAvailable: isDexAvailable } = useWithdrawalDex();
  const { chainId } = useDappStatus();

  useEffect(() => {
    setValue('mode', isDexAvailable ? 'dex' : 'lido');
  }, [isDexAvailable, chainId, setValue]);
};
