import { useWatch } from 'react-hook-form';
import invariant from 'tiny-invariant';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { VaultFormSummaryRow } from 'features/earn/shared/vault-form-ui';

import { USDDepositFormValues } from './form-context/types';

export const UsdVaultDepositTimeRow = () => {
  const { token } = useWatch<USDDepositFormValues>();
  invariant(token, 'Token is required');
  const isInstant = token !== TOKEN_SYMBOLS.usde;

  return (
    <VaultFormSummaryRow label="Deposit time" testId="deposit-time">
      {isInstant ? 'Instant' : 'up to 24 hours'}
    </VaultFormSummaryRow>
  );
};
