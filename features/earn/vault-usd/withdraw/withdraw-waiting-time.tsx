import { useWatch } from 'react-hook-form';
import { DataListRow } from '@lidofinance/lido-app-ui';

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
    <DataListRow
      label="Waiting time"
      info={waitingTimeTooltip}
      dataTestId={{ root: 'waiting-time' }}
      value={waitingTime}
    />
  );
};
