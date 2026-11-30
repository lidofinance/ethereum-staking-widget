import { useMemo } from 'react';
import invariant from 'tiny-invariant';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { getEtherscanTokenLink } from 'utils/etherscan';
import type { VaultInfoLink, VaultInfoRow } from '../../../shared/vault-page';
import { getSTGVaultContract } from '../../contracts';

export const useSTGVaultDetails = (): {
  rows: VaultInfoRow[];
  links: VaultInfoLink[];
} => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { chainId } = useDappStatus();

  invariant(publicClientMainnet, 'Public client is not available');

  const vaultAddress = getSTGVaultContract(publicClientMainnet).address;

  return useMemo(
    () => ({
      rows: [
        { label: 'Curator', value: 'Mellow' },
        { label: 'Infrastructure', value: 'Mellow' },
        {
          label: 'Vault created',
          value: '19 Sept 2025',
          info: 'The date when the vault contract was deployed.',
        },
        {
          label: 'Withdrawal wait time',
          value: 'Up to 72 hours',
          info: 'The expected time it takes for withdrawal requests to be processed and tokens to become available.',
        },
        {
          label: 'Performance fee',
          value: '10%',
          info: 'The share of yield deducted from gains before they are reflected in the token price.',
        },
        {
          label: 'Platform fee',
          value: '1%',
          info: 'The annual, pro-rated fee applied for the duration that tokens remain in the vault. The fee is reflected in the token’s share price.',
        },
      ],
      links: [
        {
          label: 'View on Etherscan',
          href: getEtherscanTokenLink(chainId, vaultAddress),
          testId: 'statEtherscanBtn',
        },
        {
          label: 'View on DeBank',
          href: 'https://debank.com/bundles/218444/portfolio',
        },
      ],
    }),
    [chainId, vaultAddress],
  );
};
