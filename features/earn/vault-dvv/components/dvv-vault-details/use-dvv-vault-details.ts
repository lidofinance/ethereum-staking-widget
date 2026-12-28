import { useMemo } from 'react';
import invariant from 'tiny-invariant';

import { useMainnetOnlyWagmi } from 'modules/web3';
import { getEtherscanTokenLink } from 'utils/etherscan';

import type { VaultInfoLink, VaultInfoRow } from '../../../shared/vault-page';
import { getDVVVaultContract } from '../../contracts';

export const useDVVVaultDetails = (): {
  rows: VaultInfoRow[];
  links: VaultInfoLink[];
} => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const chainId = publicClientMainnet?.chain?.id;
  invariant(chainId, 'Chain ID is not available');

  invariant(publicClientMainnet, 'Public client is not available');

  const vaultAddress = getDVVVaultContract(publicClientMainnet).address;

  return useMemo(
    () => ({
      rows: [
        { label: 'Curator', value: 'Steakhouse Financial' },
        { label: 'Infrastructure', value: 'Mellow' },
        {
          label: 'Vault created',
          value: '02 Aug 2024',
          info: 'The date when the vault contract was deployed.',
        },
        {
          label: 'Withdrawal wait time',
          value: 'Instant',
          info: 'The expected time it takes for withdrawal requests to be processed and tokens to become available.',
        },
        {
          label: 'Performance fee',
          value: '0%',
          info: 'The share of yield deducted from gains before they are reflected in the token price.',
        },
        {
          label: 'Platform fee',
          value: '0%',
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
          href: `https://debank.com/profile/${vaultAddress}`,
        },
      ],
    }),
    [chainId, vaultAddress],
  );
};
