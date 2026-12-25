import { z } from 'zod';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { generalErrorTexts } from 'shared/error-texts';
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
  withinBalance,
} from 'shared/validation';

import { ethCoversGas } from '../utils/form-checks';
import { EXCEEDS_DEBT } from './repay-rules';

import type {
  LendRepayFormData,
  LendRepayFormValidatedValues,
  LendRepayFormValues,
  LendRepayValidationContext,
} from './types';

const FORM_NAME = 'LendRepayForm';

const { eth, weth, usdc } = TOKEN_SYMBOLS;

export const lendRepayFormResolver = buildFormValidationResolver<
  LendRepayFormValues,
  LendRepayValidationContext,
  LendRepayFormValidatedValues
>({
  formName: FORM_NAME,
  fallbackField: 'amount',
  schema: z.object({
    amount: requiredAmount(),
    token: z.enum([eth, weth, usdc]),
    chosenWholeDebt: z.bigint().nullable(),
  }),
  afterSchema: async (validated, { readData }) => {
    if (!readData) return walletNotConnectedResult('amount');
    let data: LendRepayFormData;
    try {
      data = await readData();
    } catch (error) {
      console.warn(`[${FORM_NAME}] form data read failed`, error);
      return dataUnavailableResult(FORM_NAME, 'amount');
    }
    const { amount, token } = validated;
    const { debt, etherBalance, isSmartAccount } = data;
    const isNative = token === eth;
    const balance = isNative ? etherBalance : data.loanTokenBalance;
    if (
      !data.tokens.includes(token) ||
      debt === undefined ||
      balance === undefined
    )
      return dataUnavailableResult(FORM_NAME, 'amount');
    // an unpriced transaction keeps no reserve: the wallet prices it again
    const gasCost = data.getGasCost(token) ?? 0n;

    // in the order the errors matter: the wallet, the gas, then the debt
    parseOrThrow(
      amountSchema(
        validAmount(token),
        withinBalance(balance, token),
        // native ETH keeps the gas out of the amount; a token needs ETH for it
        isNative
          ? atMost(
              isSmartAccount
                ? balance
                : balance > gasCost
                  ? balance - gasCost
                  : 0n,
              generalErrorTexts.form.insufficientGas(gasCost),
            )
          : ethCoversGas({ etherBalance, gasCost, isSmartAccount }),
        atMost(debt, EXCEEDS_DEBT),
      ),
      amount,
    );
  },
});
