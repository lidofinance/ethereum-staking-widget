import {
  TextLink,
  TokenDvstEth,
  TokenMellowPoints,
  TokenObol,
  TokenSsv,
} from '@lidofinance/lido-app-ui';

import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { useDappStatus } from 'modules/web3';

import {
  LegacyVaultClaimTag,
  LegacyVaultPosition,
  LegacyVaultUpgradeTag,
} from '../../../shared/vault-page';
import { useDVVPosition } from '../../hooks/use-dvv-position';
import { useDVVPoints } from '../../hooks/use-dvv-points';
import {
  DVV_TOKEN_SYMBOL,
  MELLOW_POINT_SYMBOL,
  OBOL_CLAIM_URL,
  OBOL_TOKEN_SYMBOL,
  SSV_CLAIM_URL,
  SSV_TOKEN_SYMBOL,
} from '../../consts';

const MELLOW_POINTS_DOCS_URL = 'https://docs.mellow.finance/points/overview';

// one element each: the tooltip lays out each child on its own line
const DvvRewardsTip = () => (
  <span>
    Obol rewards must be claimed manually.
    <br />
    SSV rewards must be claimed manually.
    <br />
    <TextLink href={MELLOW_POINTS_DOCS_URL} size="inherit">
      Learn more
    </TextLink>
  </span>
);

const DvvPointsTip = () => (
  <span>
    For more information about how Mellow points work, please visit{' '}
    <TextLink href={MELLOW_POINTS_DOCS_URL} size="inherit">
      the Mellow website
    </TextLink>
  </span>
);

export const DVVPosition = () => {
  const {
    sharesBalance,
    usdBalance,
    isLoading: isLoadingPosition,
  } = useDVVPosition();
  const { data, isLoading: isLoadingPoints } = useDVVPoints();
  const { isDappActive, address } = useDappStatus();

  if (!isDappActive || !address) return null;

  return (
    <LegacyVaultPosition
      groups={[
        {
          caption: 'Your position',
          tokens: [
            {
              symbol: DVV_TOKEN_SYMBOL,
              icon: <TokenDvstEth />,
              amount: sharesBalance,
              usdAmount: usdBalance,
              isLoading: isLoadingPosition,
              action: !!sharesBalance && <LegacyVaultUpgradeTag />,
            },
          ],
        },
        {
          caption: 'Rewards',
          tooltip: <DvvRewardsTip />,
          tokens: [
            {
              symbol: SSV_TOKEN_SYMBOL,
              icon: <TokenSsv />,
              amount: data?.ssv.claimable,
              decimals: data?.ssv.token?.decimals,
              usdAmount: data?.ssv.usdAmount,
              isLoading: isLoadingPoints,
              action: !!data?.ssv.claimable && (
                <LegacyVaultClaimTag
                  href={SSV_CLAIM_URL(address)}
                  matomoEvent={MATOMO_EARN_EVENTS_TYPES.dvvRewardsClaimSsv}
                />
              ),
            },
            {
              symbol: OBOL_TOKEN_SYMBOL,
              icon: <TokenObol />,
              amount: data?.obol.claimable,
              decimals: data?.obol.token?.decimals,
              usdAmount: data?.obol.usdAmount,
              isLoading: isLoadingPoints,
              action: !!data?.obol.claimable && (
                <LegacyVaultClaimTag
                  href={OBOL_CLAIM_URL(address)}
                  matomoEvent={MATOMO_EARN_EVENTS_TYPES.dvvRewardsClaimObol}
                />
              ),
            },
          ],
        },
        {
          caption: 'Points',
          tooltip: <DvvPointsTip />,
          tokens: [
            {
              symbol: MELLOW_POINT_SYMBOL,
              icon: <TokenMellowPoints />,
              amount: data?.mellowPoints,
              isLoading: isLoadingPoints,
            },
          ],
        },
      ]}
    />
  );
};
