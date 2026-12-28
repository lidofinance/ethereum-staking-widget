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
  type AmountCheck,
} from 'shared/validation';

import { ethCoversGas } from '../../utils/form-checks';
import { getLendWithdrawLimit, getLendWithdrawRoute } from './withdraw-limit';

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

type KnownLimits = { supplyAssets: bigint; maxAssets: bigint };

/** the exit of this very amount over the liquidity cannot be sent */
const notBlockedExit =
  (blockedExit: LendWithdrawFormData['blockedExit']): AmountCheck =>
  (schema) =>
    schema.refine((amount) => amount !== blockedExit?.amount, {
      error: blockedExit?.message,
    });

/** the checks of an amount, in the order their errors matter */
const getLendWithdrawAmountChecks = (
  data: LendWithdrawFormData,
  { supplyAssets, maxAssets }: KnownLimits,
  { token, amount }: LendWithdrawFormValidatedValues,
): AmountCheck[] => [
  validAmount(token),
  atMost(supplyAssets, INSUFFICIENT_DEPOSIT),
  atMost(maxAssets, LIQUIDITY_LIMITED),
  notBlockedExit(data.blockedExit),
  ethCoversGas({
    etherBalance: data.etherBalance,
    gasCost: data.getGasCost(
      token,
      getLendWithdrawRoute({ ...data, amount }) === 'fallback',
    ),
    isSmartAccount: data.isSmartAccount,
  }),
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
