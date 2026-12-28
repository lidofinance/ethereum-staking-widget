import { useWatch } from 'react-hook-form';

import { VaultSubmitButton } from 'features/earn/shared/vault-form-ui';

import { useEthVaultDepositRequests } from '../hooks/use-deposit-requests';

import type { ETHDepositFormValues } from '../form-context/types';

export const EthVaultDepositSubmitButton = () => {
  const token = useWatch<ETHDepositFormValues, 'token'>({ name: 'token' });
  const { claimableRequests } = useEthVaultDepositRequests();

  return (
    <VaultSubmitButton action="deposit">
      {claimableRequests.length > 0 ? 'Claim and Deposit' : `Deposit ${token}`}
    </VaultSubmitButton>
  );
};
