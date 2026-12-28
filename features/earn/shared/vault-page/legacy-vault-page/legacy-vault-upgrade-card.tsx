import { useState } from 'react';
import { Button, IconCheck, Typography } from '@lidofinance/lido-app-ui';

import { UpgradeEarnEthIllustration } from 'assets/earn';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { useDappStatus } from 'modules/web3';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { useEthVaultAvailable } from 'features/earn/vault-eth/hooks/use-vault-available';
import { useUpgradableTokenBalances } from 'features/earn/vault-eth/upgrade-assets/use-upgradable-token-balances';
import type { EthDepositTokenUpgradable } from 'features/earn/vault-eth/types';

import { ETH_DEPOSIT_PATH } from '../../../consts';
import { DrawerRight } from '../../drawer-right';
import { useEarnGeoGate } from '../../hooks/use-earn-geo-gate';

import {
  UpgradeActions,
  UpgradeBody,
  UpgradeCard,
  UpgradeIllustration,
  UpgradeItem,
  UpgradeLayout,
  UpgradeList,
  UpgradeText,
} from './styles';

const BENEFITS = [
  'Auto-allocation across Lido’s best ETH strategies',
  'No unstaking. Rewards keep accruing',
  'Up to date with new strategies',
];

type LegacyVaultUpgradeCardProps = {
  // the legacy vault token; only its holders see the card
  token: EthDepositTokenUpgradable;
};

export const LegacyVaultUpgradeCard = ({
  token,
}: LegacyVaultUpgradeCardProps) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const { isWalletConnected } = useDappStatus();
  const { isDepositGeoAvailable } = useEarnGeoGate();
  const { isDepositEnabled } = useEthVaultAvailable();
  const { balances } = useUpgradableTokenBalances();

  // An upgrade is an EarnETH deposit. Show the card only to holders who can make it.
  // An unknown balance also hides the card, so it does not flash while it loads.
  const balance = balances[token];
  if (
    !isWalletConnected ||
    !isDepositGeoAvailable ||
    !isDepositEnabled ||
    balance == null ||
    balance <= 0n
  )
    return null;

  return (
    <>
      <UpgradeCard align="stretch" dataTestId={{ root: 'legacy-upgrade-card' }}>
        <UpgradeLayout>
          <UpgradeBody>
            <UpgradeText>
              <Typography as="h2" variant="h3" weight="medium">
                Upgrade to EarnETH
              </Typography>
              <Typography variant="body">
                Move your assets to the newest Lido vault
              </Typography>
              <UpgradeList>
                {BENEFITS.map((benefit) => (
                  <UpgradeItem key={benefit}>
                    <IconCheck aria-hidden />
                    <Typography as="span" variant="body">
                      {benefit}
                    </Typography>
                  </UpgradeItem>
                ))}
              </UpgradeList>
            </UpgradeText>
            <UpgradeActions>
              <Button
                size="small"
                href={ETH_DEPOSIT_PATH}
                onClick={() =>
                  trackMatomoEvent(
                    MATOMO_EARN_EVENTS_TYPES.earnListEarnEthBannerUpgrade,
                  )
                }
                dataTestId={{ root: 'legacy-upgrade-button' }}
              >
                Upgrade to EarnETH
              </Button>
              <Button
                variant="ghost"
                size="small"
                onClick={() => {
                  trackMatomoEvent(
                    MATOMO_EARN_EVENTS_TYPES.earnListEarnEthBannerLearnHowItWorks,
                  );
                  setIsDrawerOpen(true);
                }}
                dataTestId={{ root: 'legacy-upgrade-how-it-works' }}
              >
                Learn how it works
              </Button>
            </UpgradeActions>
          </UpgradeBody>
          <UpgradeIllustration aria-hidden="true">
            <UpgradeEarnEthIllustration />
          </UpgradeIllustration>
        </UpgradeLayout>
      </UpgradeCard>
      <DrawerRight
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />
    </>
  );
};
