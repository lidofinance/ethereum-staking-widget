import { formatEther } from 'viem';

import { config } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { QA_KEYS } from 'consts/qa-keys';
import { TOKENS } from 'consts/tokens';
import { useSwapPromo } from 'features/swap/promo';
import { useCowswapRate } from 'modules/dexes/cowswap';
import { BANNER_PENDING, defineBanner } from 'shared/banners';
import { StripLink } from 'shared/components/strip-link';
import { FormatPercent } from 'shared/formatters';
import { overrideWithQAMockNumber } from 'utils/qa';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { useDualGovernanceWarning } from '../dual-governance';
import { SWAP_BANNER_MIN_GAIN_PERCENT, getSwapGainPercent } from './swap-gain';

import type { TokenOnChain } from 'utils/token-on-chain';

// QA: `setMockDiscountRate(1.012)` sets the CoW rate before the fee
if (config.enableQaHelpers && typeof window !== 'undefined') {
  (window as any).setMockDiscountRate = (rate?: number) =>
    rate === undefined
      ? localStorage.removeItem(QA_KEYS.discountRate)
      : localStorage.setItem(QA_KEYS.discountRate, rate.toString());
}

type SwapBannerProps = {
  /** what the form stakes into: a swap only beats an L1 stake into stETH */
  tokenOut: TokenOnChain;
};

type SwapViewProps = { gainPercent: number; href: string };

const SwapView = ({ gainPercent, href }: SwapViewProps) => (
  <StripLink
    href={href}
    onClick={() => trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.swapBanner)}
    data-testid="swapBanner"
  >
    Get <FormatPercent value={gainPercent} decimals="percent" /> more stETH by
    swapping instead of staking.
  </StripLink>
);

/** while stETH is cheaper on CoW than staking; gives way to the governance warning */
export const SwapBanner = defineBanner('SwapBanner', {
  manifestSwitch: { product: 'stake', banner: 'swapBanner' },
  useDecision: ({ tokenOut }: SwapBannerProps) => {
    const swap = useSwapPromo(tokenOut.chainId);
    const dualGovernance = useDualGovernanceWarning();
    const isRelevant = swap.isAvailable && tokenOut.token === TOKENS.steth;
    // Swap sells ETH through EthFlow, quoted as WETH
    const { data: rate } = useCowswapRate({
      chainId: tokenOut.chainId,
      sellToken: TOKENS.weth,
      buyToken: TOKENS.steth,
      enabled: isRelevant,
    });

    if (!isRelevant || dualGovernance.warning) return null;
    if (dualGovernance.isPending) return BANNER_PENDING;
    if (rate === undefined) return null;
    const gainPercent = getSwapGainPercent(
      overrideWithQAMockNumber(Number(formatEther(rate)), QA_KEYS.discountRate),
    );
    return gainPercent >= SWAP_BANNER_MIN_GAIN_PERCENT
      ? { gainPercent, href: swap.href }
      : null;
  },
  View: SwapView,
  animate: true,
});
