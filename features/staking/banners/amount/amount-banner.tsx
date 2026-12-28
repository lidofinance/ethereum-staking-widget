import { BANNER_PENDING, defineBanner } from 'shared/banners';

import { AmountBannerView } from './amount-banner-view';
import { useAmountBannerVisibility } from './use-amount-banner-visibility';
import { useStethHoldings } from './use-steth-holdings';

/** the large-staker offer while the wallet holds enough stETH and wstETH, until dismissed */
export const AmountBanner = defineBanner('AmountBanner', {
  manifestSwitch: { product: 'stake', banner: 'amountBanner' },
  useDecision: () => {
    const balance = useStethHoldings();
    const { shouldShow, isPending, bannerConfig, dismiss } =
      useAmountBannerVisibility({ balance, isDismissible: true });
    if (isPending) return BANNER_PENDING;
    if (!shouldShow || !bannerConfig) return null;
    return {
      config: bannerConfig,
      placement: 'connect_wallet' as const,
      onDismiss: dismiss,
    };
  },
  View: AmountBannerView,
});

export type AfterStakeAmountBannerProps = {
  /** the ETH staked: the stETH it adds, as stETH or wstETH */
  stakedAmount: bigint;
  /** stETH and wstETH (as stETH) before the stake; none: not read for this flow */
  holdingsBefore?: bigint;
};

/** the offer once a stake takes the stETH holdings over the threshold */
export const AfterStakeAmountBanner = defineBanner('AfterStakeAmountBanner', {
  manifestSwitch: { product: 'stake', banner: 'amountBanner' },
  useDecision: ({
    stakedAmount,
    holdingsBefore,
  }: AfterStakeAmountBannerProps) => {
    // the holdings the stake left, without waiting for the wallet's to refresh
    const { shouldShow, bannerConfig } = useAmountBannerVisibility({
      balance:
        holdingsBefore === undefined ? 0n : holdingsBefore + stakedAmount,
      initialBalance: holdingsBefore,
    });
    if (!shouldShow || !bannerConfig) return null;
    return { config: bannerConfig, placement: 'after_stake' as const };
  },
  View: AmountBannerView,
});
