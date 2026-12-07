import { TOKENS } from 'consts/tokens';
import { useAmountBannerOnConnectVisibility } from 'shared/banners/amount-banners';

import type { TokenOnChain } from '../../../utils';
import { BANNER_PENDING, defineBanner } from '../core';

import { AmountBannerView } from './amount-banner-view';

/** the large-staker offer while the wallet holds enough stETH, until dismissed */
export const AmountBanner = defineBanner('AmountBanner', {
  useDecision: () => {
    const { shouldShow, isPending, bannerConfig, dismiss } =
      useAmountBannerOnConnectVisibility({ isDismissible: true });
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
  tokenOut: TokenOnChain;
  amountOut: bigint;
  /** read before the stake; none: the flow does not mint stETH */
  stethBefore?: bigint;
};

/** the offer once a stake takes the stETH balance over the threshold */
export const AfterStakeAmountBanner = defineBanner('AfterStakeAmountBanner', {
  useDecision: ({
    tokenOut,
    amountOut,
    stethBefore,
  }: AfterStakeAmountBannerProps) => {
    const isStethOut =
      tokenOut.token === TOKENS.steth && stethBefore !== undefined;
    // the balance the stake left, without waiting for the wallet's to refresh
    const { shouldShow, bannerConfig } = useAmountBannerOnConnectVisibility({
      initialBalance: stethBefore,
      balance: isStethOut ? stethBefore + amountOut : 0n,
    });
    if (!isStethOut || !shouldShow || !bannerConfig) return null;
    return { config: bannerConfig, placement: 'after_stake' as const };
  },
  View: AmountBannerView,
});
