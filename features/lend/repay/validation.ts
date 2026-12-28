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
  ValidationError,
  walletNotConnectedResult,
  withinBalance,
} from 'shared/validation';

import {
  STETH_DATA_UNAVAILABLE,
  isStEthCollateralToken,
  listLendCollateralTokens,
} from '../manage-collateral/collateral-tokens';
import { ethCoversGas } from '../utils/form-checks';
import { checkRepayCollateral, getDebtAfterRepay } from './repay-collateral';
import { EXCEEDS_DEBT } from './repay-rules';

import type {
  LendRepayCollateralData,
  LendRepayFormData,
  LendRepayFormValidatedValues,
  LendRepayFormValues,
  LendRepayValidationContext,
} from './types';

const FORM_NAME = 'LendRepayForm';

const { eth, weth, usdc } = TOKEN_SYMBOLS;

type RepayCheckArgs = Pick<LendRepayFormValues, 'token'> & {
  amount: bigint;
  data: LendRepayFormData;
  debt: bigint;
  balance: bigint;
  gasCost: bigint;
};

/** the checks of the repay, in the order the errors matter */
const checkRepay = ({
  amount,
  token,
  data,
  debt,
  balance,
  gasCost,
}: RepayCheckArgs) => {
  const { etherBalance, isSmartAccount } = data;
  parseOrThrow(
    amountSchema(
      validAmount(token),
      withinBalance(balance, token),
      // native ETH keeps the gas out of the amount; a token needs ETH for it
      token === eth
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
};

export const lendRepayFormResolver = buildFormValidationResolver<
  LendRepayFormValues,
  LendRepayValidationContext,
  LendRepayFormValidatedValues
>({
  formName: FORM_NAME,
  fallbackField: 'amount',
  schema: z.object({
    amount: z.bigint().nullable(),
    token: z.enum([eth, weth, usdc]),
    chosenWholeDebt: z.bigint().nullable(),
    collateralAmount: z.bigint().nullable(),
    collateralToken: z.string(),
  }),
  afterSchema: async (validated, { readData }) => {
    const { amount, token, collateralAmount, collateralToken } = validated;
    // the form needs a repay, a collateral withdrawal, or both
    if (!amount && !collateralAmount) parseOrThrow(requiredAmount(), null);
    if (!readData) return walletNotConnectedResult('amount');
    // reported on the field that is filled in
    const filledField = amount ? 'amount' : 'collateralAmount';
    let data: LendRepayFormData;
    try {
      data = await readData();
    } catch (error) {
      console.warn(`[${FORM_NAME}] form data read failed`, error);
      return dataUnavailableResult(FORM_NAME, filledField);
    }
    const { debt, etherBalance } = data;
    const balance = token === eth ? etherBalance : data.loanTokenBalance;
    if (!data.tokens.includes(token) || debt === undefined)
      return dataUnavailableResult(FORM_NAME, filledField);
    // an unpriced transaction keeps no reserve: the wallet prices it again
    const gasCost = data.getGasCost(token, !!collateralAmount) ?? 0n;

    if (amount) {
      if (balance === undefined)
        return dataUnavailableResult(FORM_NAME, 'amount');
      checkRepay({ amount, token, data, debt, balance, gasCost });
    }
    if (!collateralAmount) return;

    // read only for a withdrawal: a repay alone does not depend on it
    let collateral: LendRepayCollateralData | undefined;
    try {
      collateral = await data.readCollateral?.();
    } catch (error) {
      console.warn(`[${FORM_NAME}] collateral data read failed`, error);
    }
    if (
      !collateral ||
      !listLendCollateralTokens(collateral.tokens).includes(collateralToken)
    )
      return dataUnavailableResult(FORM_NAME, 'collateralAmount');
    const debtAfter = getDebtAfterRepay({ ...validated, debt }) ?? debt;
    const limit = collateral.getWithdrawLimit(debtAfter);
    if (!limit) return dataUnavailableResult(FORM_NAME, 'collateralAmount');
    const isStEth = isStEthCollateralToken(collateralToken, collateral.tokens);
    if (isStEth && !collateral.stEthRate)
      throw new ValidationError('collateralAmount', STETH_DATA_UNAVAILABLE);

    const { refusal } = checkRepayCollateral({
      collateralAmount,
      isStEth,
      stEthRate: collateral.stEthRate,
      limit,
      debtAfter,
      isFrozen: collateral.isFrozen,
    });
    if (refusal) throw new ValidationError('collateralAmount', refusal);
    // a withdrawal alone needs ETH for its gas, whatever it is received in
    if (!amount)
      parseOrThrow(
        amountSchema(
          ethCoversGas({
            etherBalance,
            gasCost: data.getWithdrawGasCost(isStEth) ?? 0n,
            isSmartAccount: data.isSmartAccount,
          }),
        ),
        collateralAmount,
        'collateralAmount',
      );
  },
});
