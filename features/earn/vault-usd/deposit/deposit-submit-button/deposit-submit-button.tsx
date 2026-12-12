import { useWatch } from 'react-hook-form';

import { VaultSubmitButton } from 'features/earn/shared/vault-form-ui';

import { useUsdVaultDepositRequests } from '../hooks/use-deposit-requests';

import type { USDDepositFormValues } from '../form-context/types';

export const UsdVaultDepositSubmitButton = () => {
  const token = useWatch<USDDepositFormValues, 'token'>({ name: 'token' });
  const { claimableRequests } = useUsdVaultDepositRequests();

  return (
    <VaultSubmitButton action="deposit">
      {claimableRequests.length > 0 ? 'Claim and Deposit' : `Deposit ${token}`}
    </VaultSubmitButton>
  );
};
