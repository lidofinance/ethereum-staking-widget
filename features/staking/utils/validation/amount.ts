import { maxUint256 } from 'viem';
import { z } from 'zod';

import { errorTexts } from '../error-texts';

import { SILENT_ISSUE } from './parse';

// zod refinements chained in order: the first failing check is reported

export type AmountCheck = (schema: z.ZodBigInt) => z.ZodBigInt;

export const amountSchema = (...checks: AmountCheck[]) =>
  checks.reduce<z.ZodBigInt>((schema, check) => check(schema), z.bigint());

/**
 * `bigint | null` in, `bigint` out; empty or 0 blocks submit without an error
 * text
 */
export const requiredAmount = () =>
  z
    .bigint()
    .nullable()
    .transform((amount, ctx) => {
      if (amount === null || amount === 0n) {
        ctx.addIssue({
          code: 'custom',
          message: errorTexts.general.form.amountRequired(),
          // the text is empty on purpose; zod would put its default there
          params: SILENT_ISSUE,
        });
        return z.NEVER;
      }
      return amount;
    });

/** 0 < amount <= uint256: a safety net, the input never produces others */
export const validAmount =
  (symbol: string): AmountCheck =>
  (schema) =>
    schema
      .positive(errorTexts.general.form.amountInvalid(symbol))
      .max(maxUint256, errorTexts.general.form.amountInvalid(symbol));

export const atLeast =
  (min: bigint, message: string): AmountCheck =>
  (schema) =>
    schema.min(min, message);

export const atMost =
  (max: bigint, message: string): AmountCheck =>
  (schema) =>
    schema.max(max, message);

export const atMostWith =
  (max: bigint, messageFor: (amount: bigint) => string): AmountCheck =>
  (schema) =>
    schema.superRefine((amount, ctx) => {
      if (amount > max)
        ctx.addIssue({ code: 'custom', message: messageFor(amount) });
    });

/** null `reason` lets everything through */
export const available =
  (reason: string | null): AmountCheck =>
  (schema) =>
    schema.refine(() => reason === null, reason ?? '');

type GasArgs = {
  etherBalance: bigint;
  gasCost: bigint;
  /** gas can be sponsored: not checked, the whole balance can be spent */
  isSmartAccount: boolean;
};

/** ETH amount: must leave the gas cost unless the wallet can be sponsored */
export const ethWithGas =
  ({ etherBalance, gasCost, isSmartAccount }: GasArgs): AmountCheck =>
  (schema) => {
    const withBalance = schema.max(
      etherBalance,
      errorTexts.general.form.insufficientBalance(etherBalance, 'ETH'),
    );
    if (isSmartAccount) return withBalance;

    const gasPaddedBalance = etherBalance - gasCost;
    return withBalance
      .refine(
        () => gasPaddedBalance >= 0n,
        errorTexts.general.form.insufficientGas(gasCost),
      )
      .max(
        gasPaddedBalance,
        errorTexts.general.form.gasReserve(gasPaddedBalance),
      );
  };

/** token amount (e.g. WETH): the ETH balance must cover the gas */
export const tokenWithEthGas =
  ({
    symbol,
    balance,
    ...gas
  }: GasArgs & { symbol: string; balance: bigint }): AmountCheck =>
  (schema) => {
    const withBalance = schema.max(
      balance,
      errorTexts.general.form.insufficientBalance(balance, symbol),
    );
    if (gas.isSmartAccount) return withBalance;
    return withBalance.refine(
      () => gas.gasCost <= gas.etherBalance,
      errorTexts.general.form.insufficientGas(gas.gasCost),
    );
  };
