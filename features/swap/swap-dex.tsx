import { useCallback, useState } from 'react';
import { Stack } from '@lidofinance/lido-app-ui';

import { CowswapDex, type CowswapTokenPair } from 'modules/dexes/cowswap';
import { Collapse } from 'shared/motion';

import { ConvertBanner, useConvertOffer } from './convert-banner';
import { SWAP_COWSWAP_PROFILE } from './cowswap';
import { useSwapChainIds } from './hooks';
import {
  SWAP_CARD_MAX_WIDTH,
  SWAP_CARD_SHADOW,
  SwapCard,
  SwapTitle,
  SwapWidgetSlot,
} from './styles';
import { SwapWalletError } from './swap-wallet-error';

const isSamePair = (a: CowswapTokenPair, b: CowswapTokenPair) =>
  a.chainId === b.chainId &&
  a.sellToken === b.sellToken &&
  a.buyToken === b.buyToken;

export const SwapDex = () => {
  const chainIds = useSwapChainIds();
  const [tokenPair, setTokenPair] = useState<CowswapTokenPair | null>(null);
  // the widget reports every amount change too; the page renders on token changes only
  const handleTokenPairChange = useCallback(
    (pair: CowswapTokenPair) =>
      setTokenPair((prev) => (prev && isSamePair(prev, pair) ? prev : pair)),
    [],
  );
  const convertOffer = useConvertOffer(tokenPair);

  return (
    <Stack gap={24}>
      <SwapTitle forwardedAs="h1">Swap</SwapTitle>
      <Stack gap={16} data-testid="swapForm">
        <SwapWalletError />
        {/* one tree with and without the banner: a new parent would reload the widget */}
        <SwapCard $hasBanner={!!convertOffer}>
          <Collapse open={!!convertOffer}>
            {convertOffer && <ConvertBanner {...convertOffer} />}
          </Collapse>
          <SwapWidgetSlot $trimBottom={!!convertOffer}>
            <CowswapDex
              profile={SWAP_COWSWAP_PROFILE}
              chainIds={chainIds}
              loaderMaxWidth={SWAP_CARD_MAX_WIDTH}
              cardShadow={SWAP_CARD_SHADOW}
              onTokenPairChange={handleTokenPairChange}
            />
          </SwapWidgetSlot>
        </SwapCard>
      </Stack>
    </Stack>
  );
};
