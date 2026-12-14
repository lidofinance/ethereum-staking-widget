import { useWatch } from 'react-hook-form';
import invariant from 'tiny-invariant';
import { DataListRow } from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';

import { USDDepositFormValues } from './form-context/types';

export const UsdVaultDepositTimeRow = () => {
  const { token } = useWatch<USDDepositFormValues>();
  invariant(token, 'Token is required');
  const isInstant = token !== TOKEN_SYMBOLS.usde;

  return (
    <DataListRow
      label="Deposit time"
      dataTestId={{ root: 'deposit-time' }}
      value={isInstant ? 'Instant' : 'up to 24 hours'}
    />
  );
};
