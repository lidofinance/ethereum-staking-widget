import { Stack } from '@lidofinance/lido-app-ui';

import { CowswapDex } from 'modules/dexes/cowswap';

import { SWAP_COWSWAP_PROFILE } from './cowswap';
import { useSwapChainIds } from './hooks';
import { SWAP_CARD_MAX_WIDTH, SWAP_CARD_SHADOW } from './styles';
import { SwapWalletError } from './swap-wallet-error';

export const SwapDex = () => {
  const chainIds = useSwapChainIds();

  return (
    <Stack gap={16} data-testid="swapForm">
      <SwapWalletError />
      <CowswapDex
        profile={SWAP_COWSWAP_PROFILE}
        chainIds={chainIds}
        loaderMaxWidth={SWAP_CARD_MAX_WIDTH}
        cardShadow={SWAP_CARD_SHADOW}
      />
    </Stack>
  );
};
