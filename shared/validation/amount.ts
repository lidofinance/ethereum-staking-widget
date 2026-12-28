import { maxUint256 } from 'viem';
import { z } from 'zod';

import { generalErrorTexts } from 'shared/error-texts';

import { BALANCE_ISSUE, REQUIRED_ISSUE } from './parse';

// zod refinements chained in order: the first failing check is reported

export type AmountCheck = (schema: z.ZodBigInt) => z.ZodBigInt;

export const amountSchema = (...checks: AmountCheck[]) =>
  checks.reduce<z.ZodBigInt>((schema, check) => check(schema), z.bigint());

/**
 * `bigint | null` in, `bigint` out; empty or 0 blocks submit with its label,
 * the field stays unmarked
 */
export const requiredAmount = () =>
  z
    .bigint()
    .nullable()
    .transform((amount, ctx) => {
      if (amount === null || amount === 0n) {
        ctx.addIssue({
          code: 'custom',
          message: generalErrorTexts.form.amountRequired(),
          params: REQUIRED_ISSUE,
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
      .positive(generalErrorTexts.form.amountInvalid(symbol))
      .max(maxUint256, generalErrorTexts.form.amountInvalid(symbol));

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

/** the input shows the balance in red on this error */
export const withinBalance =
  (balance: bigint, symbol: string): AmountCheck =>
  (schema) =>
    schema.superRefine((amount, ctx) => {
      if (amount > balance)
        ctx.addIssue({
          code: 'custom',
          message: generalErrorTexts.form.insufficientBalance(balance, symbol),
          params: BALANCE_ISSUE,
        });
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
    const withBalance = withinBalance(etherBalance, 'ETH')(schema);
    if (isSmartAccount) return withBalance;

    const gasPaddedBalance = etherBalance - gasCost;
    return withBalance
      .refine(
        () => gasPaddedBalance >= 0n,
        generalErrorTexts.form.insufficientGas(gasCost),
      )
      .max(
        gasPaddedBalance,
        generalErrorTexts.form.gasReserve(gasPaddedBalance),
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
    const withBalance = withinBalance(balance, symbol)(schema);
    if (gas.isSmartAccount) return withBalance;
    return withBalance.refine(
      () => gas.gasCost <= gas.etherBalance,
      generalErrorTexts.form.insufficientGas(gas.gasCost),
    );
  };
