import { useMemo } from 'react';
import invariant from 'tiny-invariant';

import { useVaultTotals } from 'modules/mellow-meta-vaults';
import { useMainnetOnlyWagmi } from 'modules/web3';

import { getCollectorContract, getVaultContract } from '../contracts';

export const useEthVaultTotals = () => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');
  const collector = useMemo(
    () => getCollectorContract(publicClientMainnet),
    [publicClientMainnet],
  );
  const vault = useMemo(
    () => getVaultContract(publicClientMainnet),
    [publicClientMainnet],
  );

  return useVaultTotals({ collector, vault });
};
