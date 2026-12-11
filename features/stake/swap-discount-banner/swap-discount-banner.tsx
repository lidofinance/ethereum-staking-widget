import { Button } from '@lidofinance/lido-ui';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { SWAP_PATH } from 'consts/urls';
import { useIsSwapAvailable } from 'features/swap/promo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { useSwapDiscount } from './use-swap-discount';
import { Wrap, TextWrap, OverlayLink } from './styles';

export const SwapDiscountBanner = ({ children }: React.PropsWithChildren) => {
  const isSwapAvailable = useIsSwapAvailable();
  const { data: discountPercent, isLoading } = useSwapDiscount();

  if (isLoading) return null;

  // cached data outlives `enabled`, e.g. when URL params disable swap after the fetch
  if (!isSwapAvailable || discountPercent == null) return <>{children}</>;

  return (
    <Wrap data-testid="oneInchDiscountBanner">
      <TextWrap>
        Get a <b>{discountPercent.toFixed(2)}% discount</b> by swapping to
        stETH&nbsp;on the <b>swap tab</b>
      </TextWrap>
      <OverlayLink
        href={SWAP_PATH}
        onClick={() => trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.swapDiscount)}
      >
        <Button fullwidth size="xs">
          Get discount
        </Button>
      </OverlayLink>
    </Wrap>
  );
};
