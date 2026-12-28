import { IconLink, Tag } from '@lidofinance/lido-app-ui';

import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { ETH_DEPOSIT_PATH } from '../../../consts';
import { useEarnGeoGate } from '../../hooks/use-earn-geo-gate';

// The upgrade is a deposit into EarnETH, so it follows the EarnETH geo rules
export const LegacyVaultUpgradeTag = () => {
  const { isDepositGeoAvailable } = useEarnGeoGate();
  if (!isDepositGeoAvailable) return null;

  return (
    <Tag
      variant="action"
      href={ETH_DEPOSIT_PATH}
      onClick={() =>
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnListEarnEthBannerUpgrade)
      }
      dataTestId={{ root: 'go-to-upgrade' }}
    >
      Go to upgrade
    </Tag>
  );
};

type LegacyVaultClaimTagProps = {
  href: string;
  matomoEvent?: MATOMO_EARN_EVENTS_TYPES;
};

export const LegacyVaultClaimTag = ({
  href,
  matomoEvent,
}: LegacyVaultClaimTagProps) => (
  <Tag
    variant="action"
    href={href}
    icon={<IconLink />}
    iconPosition="right"
    onClick={() => {
      if (matomoEvent) trackMatomoEvent(matomoEvent);
    }}
    dataTestId={{ root: 'claim-btn' }}
  >
    Claim
  </Tag>
);
