import { z } from 'zod';

import {
  buildFormValidationResolver,
  dataUnavailableResult,
} from 'shared/hook-form';
import {
  amountSchema,
  atMost,
  parseOrThrow,
  requiredAmount,
  validAmount,
  ValidationError,
  walletNotConnectedResult,
} from 'shared/validation';

import { ethCoversGas } from '../../utils/form-checks';
import {
  STETH_DATA_UNAVAILABLE,
  isStEthCollateralToken,
  listLendCollateralTokens,
} from '../collateral-tokens';
import { getWithdrawTokenRange } from './withdraw-amounts';
import { EXCEEDS_AVAILABLE, checkWithdrawal } from './withdraw-rules';

import type {
  LendWithdrawCollateralFormData,
  LendWithdrawCollateralFormValidatedValues,
  LendWithdrawCollateralFormValues,
  LendWithdrawCollateralValidationContext,
} from './types';

const FORM_NAME = 'LendWithdrawCollateralForm';

export const lendWithdrawCollateralFormResolver = buildFormValidationResolver<
  LendWithdrawCollateralFormValues,
  LendWithdrawCollateralValidationContext,
  LendWithdrawCollateralFormValidatedValues
>({
  formName: FORM_NAME,
  fallbackField: 'amount',
  schema: z.object({
    amount: requiredAmount(),
    token: z.string().min(1),
  }),
  afterSchema: async (validated, { readData }) => {
    if (!readData) return walletNotConnectedResult('amount');
    let data: LendWithdrawCollateralFormData;
    try {
      data = await readData();
    } catch (error) {
      console.warn(`[${FORM_NAME}] form data read failed`, error);
      return dataUnavailableResult(FORM_NAME, 'amount');
    }
    const { amount, token } = validated;
    const { limit, stEthRate } = data;
    if (!listLendCollateralTokens(data.tokens).includes(token) || !limit)
      return dataUnavailableResult(FORM_NAME, 'amount');

    const isStEth = isStEthCollateralToken(token, data.tokens);
    const range = getWithdrawTokenRange({ isStEth, stEthRate, limit });
    if (!range) throw new ValidationError('amount', STETH_DATA_UNAVAILABLE);

    // in the order the errors matter: the limit, the gas, the minimum
    parseOrThrow(
      amountSchema(
        validAmount(token),
        atMost(range.max, EXCEEDS_AVAILABLE),
        ethCoversGas({
          etherBalance: data.etherBalance,
          gasCost: data.getGasCost(isStEth),
          isSmartAccount: data.isSmartAccount,
        }),
      ),
      amount,
    );
    const { refusal } = checkWithdrawal({ amount, isStEth, stEthRate, limit });
    if (refusal) throw new ValidationError('amount', refusal);
  },
});
