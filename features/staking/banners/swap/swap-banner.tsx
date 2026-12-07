import { formatEther } from 'viem';

import { config, useConfig } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS } from 'consts/tokens';
import { SWAP_PATH } from 'consts/urls';
import { useSwapChainIds } from 'features/swap';
import { FormatPercent } from 'shared/formatters';
import { overrideWithQAMockNumber } from 'utils/qa';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { useCowswapRate, type TokenOnChain } from '../../utils';
import { BANNER_PENDING, StripLink, defineBanner } from '../core';
import { useDualGovernanceWarning } from '../dual-governance';

import { SWAP_BANNER_MIN_GAIN_PERCENT, getSwapGainPercent } from './swap-gain';

const QA_RATE_KEY = 'mock-qa-helpers-discount-rate';

// QA: `setMockDiscountRate(1.012)` sets the CoW rate before the fee
if (config.enableQaHelpers && typeof window !== 'undefined') {
  (window as any).setMockDiscountRate = (rate?: number) =>
    rate === undefined
      ? localStorage.removeItem(QA_RATE_KEY)
      : localStorage.setItem(QA_RATE_KEY, rate.toString());
}

type SwapBannerProps = {
  /** what the form stakes into: a swap only beats an L1 stake into stETH */
  tokenOut: TokenOnChain;
};

type SwapViewProps = { gainPercent: number };

const SwapView = ({ gainPercent }: SwapViewProps) => (
  <StripLink
    href={SWAP_PATH}
    onClick={() => trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.swapBanner)}
    data-testid="swapBanner"
  >
    Get <FormatPercent value={gainPercent} decimals="percent" /> more stETH by
    swapping instead of staking.
  </StripLink>
);

/** while stETH is cheaper on CoW than staking; gives way to the governance warning */
export const SwapBanner = defineBanner('SwapBanner', {
  manifestSwitch: 'swapBanner',
  useDecision: ({ tokenOut }: SwapBannerProps) => {
    // the Swap product is off in IPFS and Ledger Live
    const isSwapProduct = !useConfig().externalConfig.products.swap.disabled;
    const isSwapOnChain = useSwapChainIds().includes(tokenOut.chainId);
    const dualGovernance = useDualGovernanceWarning();
    const isRelevant =
      isSwapProduct && isSwapOnChain && tokenOut.token === TOKENS.steth;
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
      overrideWithQAMockNumber(Number(formatEther(rate)), QA_RATE_KEY),
    );
    return gainPercent >= SWAP_BANNER_MIN_GAIN_PERCENT ? { gainPercent } : null;
  },
  View: SwapView,
  animate: true,
});
