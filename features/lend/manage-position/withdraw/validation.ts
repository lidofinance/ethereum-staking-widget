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
  type AmountCheck,
} from 'shared/validation';

import { getLendWithdrawLimit } from './withdraw-limit';

import type {
  LendWithdrawFormData,
  LendWithdrawFormValidatedValues,
  LendWithdrawFormValues,
  LendWithdrawValidationContext,
} from './types';

const FORM_NAME = 'LendWithdrawForm';

export const INSUFFICIENT_DEPOSIT = 'Insufficient balance';
export const LIQUIDITY_LIMITED = 'Not enough liquidity in the market';

const { eth, weth, usdc } = TOKEN_SYMBOLS;

// A withdrawal needs ETH for its gas, whatever the token of the payout.
// An unpriced transaction or an unread balance is not checked: the wallet
// prices the transaction again.
const coversGas = (
  { etherBalance, getGasCost, isSmartAccount }: LendWithdrawFormData,
  { token }: Pick<LendWithdrawFormValidatedValues, 'token'>,
): AmountCheck => {
  const gasCost = getGasCost(token) ?? 0n;
  return (schema) =>
    schema.refine(
      () =>
        isSmartAccount || etherBalance === undefined || gasCost <= etherBalance,
      generalErrorTexts.form.insufficientGas(gasCost),
    );
};

type KnownLimits = { supplyAssets: bigint; maxAssets: bigint };

/** the checks of an amount, in the order their errors matter */
const getLendWithdrawAmountChecks = (
  data: LendWithdrawFormData,
  { supplyAssets, maxAssets }: KnownLimits,
  values: Pick<LendWithdrawFormValidatedValues, 'token'>,
): AmountCheck[] => [
  validAmount(values.token),
  atMost(supplyAssets, INSUFFICIENT_DEPOSIT),
  atMost(maxAssets, LIQUIDITY_LIMITED),
  coversGas(data, values),
];

export const lendWithdrawFormResolver = buildFormValidationResolver<
  LendWithdrawFormValues,
  LendWithdrawValidationContext,
  LendWithdrawFormValidatedValues
>({
  formName: FORM_NAME,
  fallbackField: 'amount',
  schema: z.object({
    amount: requiredAmount(),
    token: z.enum([eth, weth, usdc]),
  }),
  afterSchema: async (validated, { readData }) => {
    if (!readData) return walletNotConnectedResult('amount');
    let data: LendWithdrawFormData;
    try {
      data = await readData();
    } catch (error) {
      console.warn(`[${FORM_NAME}] form data read failed`, error);
      return dataUnavailableResult(FORM_NAME, 'amount');
    }
    // without the deposit and the limit no amount can be checked
    const { supplyAssets } = data;
    const { maxAssets } = getLendWithdrawLimit(data);
    if (supplyAssets === undefined || maxAssets === undefined)
      return dataUnavailableResult(FORM_NAME, 'amount');
    parseOrThrow(
      amountSchema(
        ...getLendWithdrawAmountChecks(
          data,
          { supplyAssets, maxAssets },
          validated,
        ),
      ),
      validated.amount,
    );
  },
});
