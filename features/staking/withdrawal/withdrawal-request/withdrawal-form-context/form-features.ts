import { useEffect } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { useWithdrawalDex } from '../../withdrawal-dex';

import type { WithdrawalMode } from './consts';
import type { WithdrawalFormInputValues } from './types';

/** the DEX (instant swap) by default while it is switched on, the queue otherwise */
export const getDefaultMode = (isDexAvailable: boolean): WithdrawalMode =>
  isDexAvailable ? 'dex' : 'lido';

/** the default mode again when the remote switch flips; a chain switch keeps
 * the user's pick */
export const useModeFollowsDexSwitch = ({
  setValue,
}: UseFormReturn<WithdrawalFormInputValues>) => {
  const { isAvailable: isDexAvailable } = useWithdrawalDex();

  useEffect(() => {
    setValue('mode', getDefaultMode(isDexAvailable));
  }, [isDexAvailable, setValue]);
};
