import { useMemo } from 'react';
import invariant from 'tiny-invariant';

import { useMainnetOnlyWagmi } from 'modules/web3';
import { getEtherscanTokenLink } from 'utils/etherscan';
import { useGGVBulkWithdrawEnabled } from '../../hooks/use-ggv-bulk-withdraw-enabled';
import type { VaultInfoLink, VaultInfoRow } from '../../../shared/vault-page';
import { getGGVVaultContract } from '../../contracts';

export const useGGVVaultDetails = (): {
  rows: VaultInfoRow[];
  links: VaultInfoLink[];
} => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const isBulkWithdraw = useGGVBulkWithdrawEnabled();
  const chainId = publicClientMainnet?.chain?.id;
  invariant(chainId, 'Chain ID is not available');

  invariant(publicClientMainnet, 'Public client is not available');

  const vaultAddress = getGGVVaultContract(publicClientMainnet).address;

  return useMemo(
    () => ({
      rows: [
        { label: 'Curator', value: 'Veda' },
        { label: 'Infrastructure', value: 'Veda' },
        {
          label: 'Vault created',
          value: '22 May 2025',
          info: 'The date when the vault contract was deployed.',
        },
        {
          label: 'Withdrawal wait time',
          value: isBulkWithdraw ? 'Instant' : '~3 days',
          info: 'The expected time it takes for withdrawn tokens to become available.',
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
          href: `https://debank.com/profile/${vaultAddress}`,
        },
      ],
    }),
    [chainId, vaultAddress, isBulkWithdraw],
  );
};
