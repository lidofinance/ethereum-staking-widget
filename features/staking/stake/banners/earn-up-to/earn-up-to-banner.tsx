import styled from 'styled-components';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { useEthVaultPromo } from 'features/earn/promo';
import { FormatPercent } from 'shared/formatters';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { StripLink, defineBanner, useBannerEnabled } from '../core';

// across the modal's bottom edge: out through its padding (lido-app-ui's own)
const ModalEdgeStrip = styled(StripLink)`
  margin: var(--lido-app-ui-space-8) calc(-1 * var(--local-padding, 32px))
    calc(-1 * var(--local-padding, 32px));
  padding-inline: var(--lido-app-ui-space-40);
`;

type EarnUpToView = { apy?: number; href: string };

const EarnUpToView = ({ apy, href }: EarnUpToView) => (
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
  useDecision: () => {
    const isEnabled = useBannerEnabled('earnUpToBanner');
    const { isAvailable, apy, href } = useEthVaultPromo();
    if (!isEnabled || !isAvailable) return null;
    return { apy, href };
  },
  View: EarnUpToView,
});
