import { CloseButton, Description, TextLink } from '@lidofinance/lido-app-ui';

import { VaultEthIcon } from 'assets/earn-v2';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { useEthVaultPromo } from 'features/earn/promo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { BANNER_PENDING, defineBanner, useBannerEnabled } from '../core';

import { useWeekDismissal } from './use-week-dismissal';
import {
  Card,
  Close,
  Content,
  Glow,
  IconTile,
  TileIcon,
  Title,
} from './styles';

const DISMISSED_COOKIE = 'lido-explore-earneth-dismissed';

type ExploreEarnView = { href: string; onDismiss: () => void };

const ExploreEarnView = ({ href, onDismiss }: ExploreEarnView) => (
  <Card aria-label="Explore EarnETH" data-testid="exploreEarnBanner">
    <Glow aria-hidden />
    <IconTile aria-hidden>
      <TileIcon>
        <VaultEthIcon width={73.85} height={73.85} />
      </TileIcon>
    </IconTile>
    <Content>
      <Title>Explore EarnETH</Title>
      <Description color="secondary">
        Explore ETH-denominated strategies in Lido Earn.
      </Description>
      <Description>
        <TextLink
          size="inherit"
          href={href}
          onClick={() =>
            trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.vaultsBanner)
          }
        >
          Learn more
        </TextLink>
      </Description>
    </Content>
    <Close>
      <CloseButton aria-label="Dismiss" onClick={onDismiss} />
    </Close>
  </Card>
);

/** EarnETH while it takes deposits; a dismissal lasts a week */
export const ExploreEarnBanner = defineBanner('ExploreEarnBanner', {
  useDecision: () => {
    const isEnabled = useBannerEnabled('earnExploreBanner');
    const { isAvailable, href } = useEthVaultPromo();
    const { isDismissed, dismiss } = useWeekDismissal(DISMISSED_COOKIE);
    if (!isEnabled || !isAvailable) return null;
    if (isDismissed === undefined) return BANNER_PENDING;
    return isDismissed ? null : { href, onDismiss: dismiss };
  },
  View: ExploreEarnView,
});
