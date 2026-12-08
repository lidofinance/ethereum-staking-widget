import { useWatch } from 'react-hook-form';

import { VaultFormSummaryRow } from 'features/earn/shared/vault-form-ui';

import { USD_WITHDRAW_TOKEN_TEXT } from './consts';
import { asUsdWithdrawToken } from '../utils';
import { UsdVaultWithdrawFormValues } from './form-context/types';

export const UsdVaultWithdrawWaitingTime = () => {
  const token = useWatch<UsdVaultWithdrawFormValues, 'token'>({
    name: 'token',
  });
  const { waitingTime, waitingTimeTooltip } =
    USD_WITHDRAW_TOKEN_TEXT[asUsdWithdrawToken(token)];

  return (
    <VaultFormSummaryRow
      label="Waiting time"
      tooltip={waitingTimeTooltip}
      testId="waiting-time"
    >
      {waitingTime}
    </VaultFormSummaryRow>
  );
};
