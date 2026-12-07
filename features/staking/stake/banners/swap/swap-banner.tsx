import { formatEther } from 'viem';

import { config, useConfig } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS } from 'consts/tokens';
import { SWAP_PATH } from 'consts/urls';
import { useSwapChainIds } from 'features/swap';
import { FormatPercent } from 'shared/formatters';
import { overrideWithQAMockNumber } from 'utils/qa';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { useCowswapRate, type TokenOnChain } from '../../../utils';
import { StripLink, defineBanner, useBannerEnabled } from '../core';
import { useDualGovernanceWarning } from '../dual-governance';

import { SWAP_BANNER_MIN_GAIN_PERCENT, getSwapGainPercent } from './swap-gain';

const QA_RATE_KEY = 'mock-qa-helpers-discount-rate';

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

type SwapView = { gainPercent: number };

const SwapView = ({ gainPercent }: SwapView) => (
  <StripLink
    href={SWAP_PATH}
    onClick={() => trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.swapBanner)}
    data-testid="swapBanner"
  >
    Get <FormatPercent value={gainPercent} decimals="percent" /> more stETH on
    Swap
  </StripLink>
);

/** while stETH is cheaper on CoW than staking; gives way to the governance warning */
export const SwapBanner = defineBanner('SwapBanner', {
  useDecision: ({ tokenOut }: SwapBannerProps) => {
    const isEnabled = useBannerEnabled('swapBanner');
    // off as a product in IPFS and Ledger Live, or on the chain
    const isSwapOff = useConfig().externalConfig.products.swap.disabled;
    const isSwapOnChain = useSwapChainIds().includes(tokenOut.chainId);
    const { warning } = useDualGovernanceWarning();
    const isRelevant =
      isEnabled &&
      !isSwapOff &&
      isSwapOnChain &&
      tokenOut.token === TOKENS.steth;
    // Swap sells ETH through EthFlow, quoted as WETH
    const { data: rate } = useCowswapRate({
      chainId: tokenOut.chainId,
      sellToken: TOKENS.weth,
      buyToken: TOKENS.steth,
      enabled: isRelevant,
    });

    if (!isRelevant || warning || rate === undefined) return null;
    const gainPercent = getSwapGainPercent(
      overrideWithQAMockNumber(Number(formatEther(rate)), QA_RATE_KEY),
    );
    return gainPercent >= SWAP_BANNER_MIN_GAIN_PERCENT ? { gainPercent } : null;
  },
  View: SwapView,
  animate: true,
});
