import type { ReactNode } from 'react';
import { TokenGg } from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';

import { LegacyVaultPosition } from '../../../shared/vault-page';
import { useGGVPosition } from '../../hooks/use-ggv-position';
import { GGV_TOKEN_SYMBOL } from '../../consts';

// EarnETH does not accept GG, so the position has no upgrade action
type GGVPositionProps = {
  requests?: ReactNode;
};

export const GGVPosition = ({ requests }: GGVPositionProps) => {
  const { isDappActive } = useDappStatus();
  const {
    sharesBalance,
    usdBalance,
    isLoading,
    usdQuery: { isLoading: isLoadingUsd },
  } = useGGVPosition();

  if (!isDappActive) return null;

  return (
    <LegacyVaultPosition
      requests={requests}
      groups={[
        {
          caption: 'Your position',
          tokens: [
            {
              symbol: GGV_TOKEN_SYMBOL,
              icon: <TokenGg />,
              amount: sharesBalance,
              usdAmount: usdBalance,
              isLoading: isLoading || isLoadingUsd,
            },
          ],
        },
      ]}
    />
  );
};
