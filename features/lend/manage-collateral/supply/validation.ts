import { z } from 'zod';

import {
  buildFormValidationResolver,
  dataUnavailableResult,
} from 'shared/hook-form';
import {
  amountSchema,
  parseOrThrow,
  requiredAmount,
  validAmount,
  ValidationError,
  walletNotConnectedResult,
  withinBalance,
} from 'shared/validation';

import { ethCoversGas } from '../../utils/form-checks';
import {
  STETH_DATA_UNAVAILABLE,
  isStEthCollateralToken,
  listLendCollateralTokens,
} from '../collateral-tokens';
import { findSupplyRefusal } from './supply-rules';

import type {
  LendSupplyCollateralFormData,
  LendSupplyCollateralFormValidatedValues,
  LendSupplyCollateralFormValues,
  LendSupplyCollateralValidationContext,
} from './types';

const FORM_NAME = 'LendSupplyCollateralForm';

export const lendSupplyCollateralFormResolver = buildFormValidationResolver<
  LendSupplyCollateralFormValues,
  LendSupplyCollateralValidationContext,
  LendSupplyCollateralFormValidatedValues
>({
  formName: FORM_NAME,
  fallbackField: 'amount',
  schema: z.object({
    amount: requiredAmount(),
    token: z.string().min(1),
  }),
  afterSchema: async (validated, { readData }) => {
    if (!readData) return walletNotConnectedResult('amount');
    let data: LendSupplyCollateralFormData;
    try {
      data = await readData();
    } catch (error) {
      console.warn(`[${FORM_NAME}] form data read failed`, error);
      return dataUnavailableResult(FORM_NAME, 'amount');
    }
    const { amount, token } = validated;
    if (!listLendCollateralTokens(data.tokens).includes(token))
      return dataUnavailableResult(FORM_NAME, 'amount');

    const isStEth = isStEthCollateralToken(token, data.tokens);
    // stETH needs its balance and its rate; they are read together
    if (isStEth && !data.stEth)
      throw new ValidationError('amount', STETH_DATA_UNAVAILABLE);
    const balance = isStEth ? data.stEth?.balance : data.collateralBalance;
    if (balance === undefined || !data.buckets)
      return dataUnavailableResult(FORM_NAME, 'amount');

    parseOrThrow(
      amountSchema(
        validAmount(token),
        withinBalance(balance, token),
        ethCoversGas({
          etherBalance: data.etherBalance,
          gasCost: data.getGasCost(isStEth),
          isSmartAccount: data.isSmartAccount,
        }),
      ),
      amount,
    );

    const refusal = findSupplyRefusal({
      amount,
      token,
      isStEth,
      stEthRate: data.stEth?.rate,
      buckets: data.buckets,
      minDeposit: data.minDeposit,
      minActivation: data.minActivation,
      hasInstantActivation: data.hasInstantActivation,
      collateralDecimals: data.collateralDecimals,
    });
    if (refusal) throw new ValidationError('amount', refusal);
  },
});
