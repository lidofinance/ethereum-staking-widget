import { Description, TextLink } from '@lidofinance/lido-app-ui';

import GlowSrc from 'assets/banners/explore-earn-glow.svg';
import { VaultEthIcon } from 'assets/earn';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { useEthVaultPromo } from 'features/earn/promo';
import {
  BANNER_PENDING,
  defineBanner,
  useBannerDismissal,
} from 'shared/banners';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import {
  Card,
  Close,
  Content,
  ExploreGlow,
  IconTile,
  TileIcon,
  Title,
} from './styles';

// bump the version when the banner changes: it shows again to those who dismissed it
const DISMISSAL = { id: 'explore-earneth', version: 1, days: 7 };

type ExploreEarnViewProps = { href: string; onDismiss: () => void };

const ExploreEarnView = ({ href, onDismiss }: ExploreEarnViewProps) => (
  <Card aria-label="Explore EarnETH" data-testid="exploreEarnBanner">
    <ExploreGlow src={GlowSrc} alt="" aria-hidden />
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
    <Close aria-label="Dismiss" onClick={onDismiss} />
  </Card>
);

/** EarnETH while it takes deposits; a dismissal lasts a week */
export const ExploreEarnBanner = defineBanner('ExploreEarnBanner', {
  manifestSwitch: { product: 'stake', banner: 'exploreEarnBanner' },
  useDecision: () => {
    const { isAvailable, href } = useEthVaultPromo();
    const { isDismissed, dismiss } = useBannerDismissal(DISMISSAL);
    if (!isAvailable) return null;
    if (isDismissed === undefined) return BANNER_PENDING;
    return isDismissed ? null : { href, onDismiss: dismiss };
  },
  View: ExploreEarnView,
});
