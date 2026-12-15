import React from 'react';
import { Block } from '@lidofinance/lido-ui';

import { BunkerInfo } from './bunker-info';
import { PausedInfo } from './paused-info';
import { useWithdrawals } from 'features/withdrawals/contexts/withdrawals-context';
import { useWatch } from 'react-hook-form';
import {
  RequestFormInputType,
  getEffectiveRequestMode,
} from 'features/withdrawals/request/request-form-context';

import { FormController } from 'shared/hook-form/form-controller';
import { TokenSelectRequest } from './controls/token-select-request';
import { TokenAmountInputRequest } from './controls/token-amount-input-request';
import { InputGroupRequest } from './controls/input-group-request';
import { RequestsInfo } from './requests-info';
import { ModePickerRequest } from './controls/mode-picker-request';
import { LidoOption } from './options/lido-option';
import {
  SubmitButtonRequest,
  useRequestSubmitButtonProps,
} from './controls/submit-button-request';
import { TransactionInfo } from './transaction-info';
import { DexWithdrawal, useWithdrawalDex } from 'features/dex-withdrawals';
import { Hidden } from 'shared/components/hidden';

export const RequestForm = () => {
  const { isBunker, isPaused } = useWithdrawals();
  // conditional render breaks useFormState, so it can't be inside SubmitButton
  const submitButtonProps = useRequestSubmitButtonProps();
  const modeForm = useWatch<RequestFormInputType, 'mode'>({ name: 'mode' });
  const { enabled: isWithdrawalDexEnabled } = useWithdrawalDex();

  const mode = getEffectiveRequestMode(modeForm, isWithdrawalDexEnabled);

  return (
    <Block data-testid="requestForm" data-snow-surface="card">
      {isPaused && <PausedInfo />}
      {isBunker && <BunkerInfo />}
      <FormController>
        {isWithdrawalDexEnabled && <ModePickerRequest />}
        <Hidden show={mode === 'lido'}>
          <InputGroupRequest>
            <TokenSelectRequest />
            <TokenAmountInputRequest />
          </InputGroupRequest>
          <RequestsInfo />
          <LidoOption />
          <SubmitButtonRequest {...submitButtonProps} />
          <TransactionInfo />
        </Hidden>
        {mode === 'dex' && <DexWithdrawal />}
      </FormController>
    </Block>
  );
};
