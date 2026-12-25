import { z } from 'zod';

import { TOKEN_SYMBOLS } from 'consts/tokens';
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
  walletNotConnectedResult,
} from 'shared/validation';

import { ethCoversGas } from '../utils/form-checks';
import { getOverLimitText } from './borrow-rules';

import type {
  LendBorrowFormData,
  LendBorrowFormValidatedValues,
  LendBorrowFormValues,
  LendBorrowValidationContext,
} from './types';

const FORM_NAME = 'LendBorrowForm';

const { eth, weth, usdc } = TOKEN_SYMBOLS;

export const lendBorrowFormResolver = buildFormValidationResolver<
  LendBorrowFormValues,
  LendBorrowValidationContext,
  LendBorrowFormValidatedValues
>({
  formName: FORM_NAME,
  fallbackField: 'amount',
  schema: z.object({
    amount: requiredAmount(),
    token: z.enum([eth, weth, usdc]),
  }),
  afterSchema: async (validated, { readData }) => {
    if (!readData) return walletNotConnectedResult('amount');
    let data: LendBorrowFormData;
    try {
      data = await readData();
    } catch (error) {
      console.warn(`[${FORM_NAME}] form data read failed`, error);
      return dataUnavailableResult(FORM_NAME, 'amount');
    }
    const { amount, token } = validated;
    const { limit } = data;
    if (!data.tokens.includes(token) || !limit)
      return dataUnavailableResult(FORM_NAME, 'amount');

    parseOrThrow(
      amountSchema(
        validAmount(token),
        atMost(limit.max, getOverLimitText(limit)),
        ethCoversGas({
          etherBalance: data.etherBalance,
          gasCost: data.getGasCost(token),
          isSmartAccount: data.isSmartAccount,
        }),
      ),
      amount,
    );
  },
});
