import { type FC, useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Tag, TextLink, Typography } from '@lidofinance/lido-app-ui';
import { useDappStatus } from 'modules/web3';
import { TOKENS, TOKEN_SYMBOLS } from 'consts/tokens';
import { TokenDvstethIcon, TokenStrethIcon } from 'assets/earn';
import { FormatToken } from 'shared/formatters/format-token';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { MELLOW_VAULTS_QUERY_SCOPE } from 'modules/mellow-meta-vaults/consts';
import { QA_KEYS } from 'consts/qa-keys';
import { overrideWithQAMockBigInt } from 'utils/qa';
import { useReferralQueryValue } from 'shared/hooks/use-query-values-form';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';
import { useEarnGeoGate } from 'features/earn/shared/hooks/use-earn-geo-gate';

import {
  UpgradeAssets,
  UpgradeAssetsHeader,
  UpgradeAssetsList,
  UpgradeAssetsRow,
  UpgradeAssetsAmount,
  UpgradeAssetsTokenIcon,
} from './styles';
import { useUpgradableTokenBalances } from './use-upgradable-token-balances';
import { ETH_VAULT_DEPOSIT_TOKENS_UPGRADABLE } from '../consts';
import { useEthVaultDrawer } from '../drawer-context';
import { useEthVaultAvailable } from '../hooks/use-vault-available';
import { useEthVaultDeposit } from '../deposit/hooks';
import { EthDepositTokenUpgradable } from '../types';

const TOKEN_ICON_MAP = {
  [TOKENS.streth]: <TokenStrethIcon />,
  [TOKENS.dvsteth]: <TokenDvstethIcon />,
};

const getMatomoEventForToken = (token: EthDepositTokenUpgradable) => {
  switch (token) {
    case TOKENS.streth:
      return MATOMO_EARN_EVENTS_TYPES.earnEthStrethTokenUpgrade;
    case TOKENS.dvsteth:
      return MATOMO_EARN_EVENTS_TYPES.earnEthDvstethTokenUpgrade;
    default:
      return undefined;
  }
};

type UpgradeArgs = {
  token: EthDepositTokenUpgradable;
};

export const UpgradeAssetsBlock: FC = () => {
  const { isWalletConnected, address, chainId } = useDappStatus();
  const queryClient = useQueryClient();
  const { balances, fetchBalances } = useUpgradableTokenBalances();
  // The connection as of the latest render, read when an upgrade resumes
  // after its awaits: the upgrade itself keeps the account it started with
  const connectionRef = useRef({ address, chainId });
  connectionRef.current = { address, chainId };
  const [isUpgrading, setIsUpgrading] = useState(false);
  const referral = useReferralQueryValue();
  const { isDepositGeoAvailable } = useEarnGeoGate();
  const { isDepositEnabled } = useEthVaultAvailable();
  const { openDrawer: openDrawerRight } = useEthVaultDrawer();

  // an upgrade deposits the whole balance with no quote displayed
  const { deposit } = useEthVaultDeposit({
    shownQuote: undefined,
    refetchQuote: undefined,
  });

  const upgrade = useCallback(
    async ({ token }: UpgradeArgs) => {
      setIsUpgrading(true);

      try {
        // keyed to the account this upgrade started for, see fetchBalances
        const balancesData = await fetchBalances().catch(() => undefined);
        if (!balancesData) return;
        // the deposit below would still run as the account it captured: an
        // upgrade started for one account must not continue under another
        if (
          connectionRef.current.address !== address ||
          connectionRef.current.chainId !== chainId
        )
          return;

        const balanceAmount = balancesData[token] ?? 0n;
        const depositAmount = overrideWithQAMockBigInt(
          balanceAmount,
          QA_KEYS.earnEthUpgradeAmount,
        );

        if (!depositAmount) return;

        const isDepositSuccessful = await deposit({
          amount: depositAmount,
          token,
          referral,
        });
        if (isDepositSuccessful) {
          const matomoEvent = getMatomoEventForToken(token);
          if (matomoEvent) {
            trackMatomoEvent(matomoEvent);
          }
          await fetchBalances().catch(() => undefined);
          await Promise.all([
            queryClient.refetchQueries(
              { queryKey: [MELLOW_VAULTS_QUERY_SCOPE] },
              { cancelRefetch: true, throwOnError: false },
            ),
            // for refetching the vault user balance
            queryClient.refetchQueries(
              { queryKey: [ETH_VAULT_QUERY_SCOPE] },
              { cancelRefetch: true, throwOnError: false },
            ),
          ]);
        }
      } finally {
        setIsUpgrading(false);
      }
    },
    [deposit, queryClient, referral, fetchBalances, address, chainId],
  );

  // An upgrade is a deposit: hide the block when deposits are paused, even if
  // balances are still cached from before the pause
  if (!isWalletConnected || !isDepositGeoAvailable || !isDepositEnabled)
    return null;

  const tokensWithBalance = ETH_VAULT_DEPOSIT_TOKENS_UPGRADABLE.filter(
    (token) => {
      const balance = balances[token];
      return balance != null && balance > 0n;
    },
  );

  if (tokensWithBalance.length === 0) return null;

  return (
    <UpgradeAssets
      padding={24}
      gap={12}
      align="stretch"
      dataTestId={{ root: 'upgradable-tokens-banner' }}
    >
      <UpgradeAssetsHeader>
        <Typography as="h2" variant="caption" color="tertiary">
          Available to upgrade
        </Typography>
        <Typography variant="description" weight="semibold">
          <TextLink
            size="inherit"
            onClick={() => {
              trackMatomoEvent(
                MATOMO_EARN_EVENTS_TYPES.earnListEarnEthBannerLearnHowItWorks,
              );
              openDrawerRight({ hideUpgradeNowButton: true });
            }}
            dataTestId={{ root: 'howItWorksButton' }}
          >
            How it works
          </TextLink>
        </Typography>
      </UpgradeAssetsHeader>
      <UpgradeAssetsList>
        {tokensWithBalance.map((token) => (
          <UpgradeAssetsRow key={token} data-testid={token}>
            <UpgradeAssetsAmount>
              <UpgradeAssetsTokenIcon aria-hidden="true">
                {TOKEN_ICON_MAP[token]}
              </UpgradeAssetsTokenIcon>
              <Typography variant="body" weight="semibold">
                <FormatToken
                  amount={balances[token]}
                  symbol={TOKEN_SYMBOLS[token]}
                  data-testid="amount-to-upgrade"
                />
              </Typography>
            </UpgradeAssetsAmount>
            {/* Tag has no spinner: the tx modal shows the progress. */}
            <Tag
              as="button"
              variant="action"
              onClick={() => upgrade({ token })}
              disabled={isUpgrading}
              dataTestId={{ root: 'upgrade-button' }}
            >
              Upgrade
            </Tag>
          </UpgradeAssetsRow>
        ))}
      </UpgradeAssetsList>
    </UpgradeAssets>
  );
};
