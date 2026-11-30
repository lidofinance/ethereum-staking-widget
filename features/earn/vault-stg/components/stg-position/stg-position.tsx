import {
  TextLink,
  TokenMellowPoints,
  TokenStrEth,
} from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';

import {
  LegacyVaultPosition,
  LegacyVaultUpgradeTag,
} from '../../../shared/vault-page';
import { STG_TOKEN_SYMBOL, MELLOW_POINT_SYMBOL } from '../../consts';
import { useSTGPosition } from '../../hooks/use-stg-position';

const PointsTip = () => (
  <>
    For more information about how Mellow points work, please visit{' '}
    <TextLink href="https://docs.mellow.finance/points/overview" size="inherit">
      the Mellow website
    </TextLink>
  </>
);

export const STGPosition = () => {
  const { isDappActive } = useDappStatus();
  const {
    data,
    mellowPoints,
    isLoading,
    usdBalance,
    usdQuery: { isLoading: isLoadingUsd } = { isLoading: false },
  } = useSTGPosition();

  if (!isDappActive) return null;

  const sharesBalance = data?.strethSharesBalance;

  return (
    <LegacyVaultPosition
      groups={[
        {
          caption: 'My position',
          tokens: [
            {
              symbol: STG_TOKEN_SYMBOL,
              icon: <TokenStrEth />,
              amount: sharesBalance,
              usdAmount: usdBalance,
              isLoading: isLoading || isLoadingUsd,
              action: !!sharesBalance && <LegacyVaultUpgradeTag />,
            },
          ],
        },
        {
          caption: 'Points',
          tooltip: <PointsTip />,
          tokens: [
            {
              symbol: MELLOW_POINT_SYMBOL,
              icon: <TokenMellowPoints />,
              amount: mellowPoints,
              isLoading,
            },
          ],
        },
      ]}
    />
  );
};
