import { useEffect } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';

import { useWithdrawalDex } from '../../withdrawal-dex';

import type { WithdrawalMode } from './consts';
import type { WithdrawalFormInputValues } from './types';

/** the DEX (instant swap) by default wherever it is on offer, the queue elsewhere */
export const getDefaultMode = (isDexAvailable: boolean): WithdrawalMode =>
  isDexAvailable ? 'dex' : 'lido';

/** the default mode again on every chain switch and manifest flip; the user
 * can change it */
export const useModeFollowsChain = ({
  setValue,
}: UseFormReturn<WithdrawalFormInputValues>) => {
  const { isAvailable: isDexAvailable } = useWithdrawalDex();
  const { chainId } = useDappStatus();

  useEffect(() => {
    setValue('mode', getDefaultMode(isDexAvailable));
  }, [isDexAvailable, chainId, setValue]);
};
