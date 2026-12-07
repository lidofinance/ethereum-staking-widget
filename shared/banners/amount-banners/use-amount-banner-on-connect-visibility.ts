import { useCallback } from 'react';
import { useRouter } from 'next/router';

import { useConfig } from 'config';
import { useDappStatus, useStethBalance } from 'modules/web3';
import { useLocalStorage } from 'shared/hooks/use-local-storage';

import { AMOUNT_BANNER_DISMISSED_STORAGE_KEY } from './consts';
import { useAmountBanner } from './use-amount-banner';
import type { AmountBannerConfig } from './types';

type UseAmountBannerOnConnectVisibilityArgs = {
  /** the stETH balance before a stake: one already over the threshold shows nothing */
  initialBalance?: bigint;
  /** the stETH balance to judge; the wallet's by default */
  balance?: bigint;
  isDismissible?: boolean;
};

type AmountBannerVisibility = {
  shouldShow: boolean;
  /** shown once the wallet's balance is read */
  isPending: boolean;
  bannerConfig: AmountBannerConfig | null;
  dismiss: () => void;
};

export const useAmountBannerOnConnectVisibility = ({
  initialBalance,
  balance,
  isDismissible,
}: UseAmountBannerOnConnectVisibilityArgs): AmountBannerVisibility => {
  const { address } = useDappStatus();
  const { query, pathname } = useRouter();
  const { products } = useConfig().externalConfig;
  const { data: walletBalance } = useStethBalance();
  const stethBalance = balance ?? walletBalance;
  const bannerConfig = useAmountBanner(stethBalance, initialBalance);

  const isEnabled = products.stake.banners.amountBanner.enabled;
  const isReferralUser = Boolean(query.ref);
  // Prevent showing banner on earn vault pages
  const isVaultPage = pathname === '/earn/[vault]/[action]';

  const [isDismissed, setDismissed] = useLocalStorage(
    AMOUNT_BANNER_DISMISSED_STORAGE_KEY,
    false,
  );

  const dismiss = useCallback(() => {
    setDismissed(true);
  }, [setDismissed]);

  const notDismissedOrNotDismissible = !isDismissible || !isDismissed;

  const canShow =
    isEnabled &&
    !!address &&
    !isReferralUser &&
    notDismissedOrNotDismissible &&
    !isVaultPage;

  return {
    shouldShow: canShow && stethBalance !== undefined && bannerConfig !== null,
    isPending: canShow && stethBalance === undefined,
    bannerConfig,
    dismiss,
  };
};
