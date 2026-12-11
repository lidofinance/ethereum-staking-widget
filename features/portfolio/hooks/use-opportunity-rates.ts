import { useMemo } from 'react';

import { useLidoApr } from 'shared/hooks/useLidoApr';
import { useEthVaultApy } from 'features/earn/vault-eth/hooks/use-vault-apy';
import { useUsdVaultApy } from 'features/earn/vault-usd/hooks/use-vault-apy';

import type { OpportunityRates } from '../utils';

// live rates of stake, Earn ETH and Earn USD, percent units
export const useOpportunityRates = (): OpportunityRates => {
  const { apr: lidoApr } = useLidoApr();
  const { apy: earnEthApy } = useEthVaultApy();
  const { apy: earnUsdApy } = useUsdVaultApy();

  return useMemo(
    () => ({
      staking: lidoApr ? Number(lidoApr) : undefined,
      earnEth: earnEthApy,
      earnUsd: earnUsdApy,
    }),
    [lidoApr, earnEthApy, earnUsdApy],
  );
};
