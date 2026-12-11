import { useCallback } from 'react';

import { useDappStatus } from 'modules/web3';
import { useLocalStorage } from 'shared/hooks/use-local-storage';
import { useReferralQueryValue } from 'shared/hooks/use-query-values-form';

import { AMOUNT_BANNER_DISMISSED_STORAGE_KEY } from './consts';
import { useAmountBanner } from './use-amount-banner';
import type { AmountBannerConfig } from './types';

type UseAmountBannerVisibilityArgs = {
  /** the stETH to judge, wstETH counted as stETH (useStethHoldings); undefined until read */
  balance: bigint | undefined;
  /** the same before a stake: one already over the threshold shows nothing */
  initialBalance?: bigint;
  isDismissible?: boolean;
};

type AmountBannerVisibility = {
  shouldShow: boolean;
  /** it may show, the balance is not read yet */
  isPending: boolean;
  bannerConfig: AmountBannerConfig | null;
  dismiss: () => void;
};

export const useAmountBannerVisibility = ({
  initialBalance,
  balance,
  isDismissible,
}: UseAmountBannerVisibilityArgs): AmountBannerVisibility => {
  const { address } = useDappStatus();
  const bannerConfig = useAmountBanner(balance, initialBalance);

  const isReferralUser = !!useReferralQueryValue();

  const [isDismissed, setDismissed] = useLocalStorage(
    AMOUNT_BANNER_DISMISSED_STORAGE_KEY,
    false,
  );

  const dismiss = useCallback(() => {
    setDismissed(true);
  }, [setDismissed]);

  const notDismissedOrNotDismissible = !isDismissible || !isDismissed;

  const canShow = !!address && !isReferralUser && notDismissedOrNotDismissible;

  return {
    shouldShow: canShow && balance !== undefined && bannerConfig !== null,
    isPending: canShow && balance === undefined,
    bannerConfig,
    dismiss,
  };
};
