import styled from 'styled-components';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { useEthVaultPromo, useEthVaultPromoApy } from 'features/earn/promo';
import { defineBanner } from 'shared/banners';
import { StripLink } from 'shared/components/strip-link';
import { FormatPercent } from 'shared/formatters';
import { trackMatomoEvent } from 'utils/track-matomo-event';

// across the modal's bottom edge: out through its padding (lido-app-ui's own)
const ModalEdgeStrip = styled(StripLink)`
  margin: var(--lido-app-ui-space-8) calc(-1 * var(--local-padding, 32px))
    calc(-1 * var(--local-padding, 32px));
  padding-inline: var(--lido-app-ui-space-40);
`;

type EarnUpToViewProps = { apy?: number; href: string };

const EarnUpToView = ({ apy, href }: EarnUpToViewProps) => (
  <ModalEdgeStrip
    href={href}
    onClick={() => trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.startEarning)}
    data-testid="earnUpToBanner"
  >
    {apy ? (
      <>
        Earn up to <FormatPercent value={apy} decimals="percent" /> APY with
        EarnETH
      </>
    ) : (
      'Earn with EarnETH'
    )}
  </ModalEdgeStrip>
);

/** EarnETH after a stake, while it takes deposits */
export const EarnUpToBanner = defineBanner('EarnUpToBanner', {
  manifestSwitch: { product: 'stake', banner: 'earnUpToBanner' },
  useDecision: () => {
    const { isAvailable, href } = useEthVaultPromo();
    const apy = useEthVaultPromoApy();
    return isAvailable ? { apy, href } : null;
  },
  View: EarnUpToView,
});
