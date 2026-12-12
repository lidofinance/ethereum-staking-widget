import {
  amountSchema,
  parseOrThrow,
  walletNotConnectedResult,
  type AmountCheck,
} from 'shared/validation';
import {
  buildFormValidationResolver,
  dataUnavailableResult,
} from 'shared/hook-form';

import type { FieldValues, Path } from 'react-hook-form';
import type { z } from 'zod';

export type VaultFormValidationContext<TData> = {
  /** reads the wallet data the checks need; null without a wallet */
  readData: (() => Promise<TData>) | null;
};

type VaultFormValues = FieldValues & { amount: bigint };

type BuildVaultFormResolverArgs<
  TInput extends FieldValues,
  TOutput extends VaultFormValues,
  TData,
> = {
  formName: string;
  schema: z.ZodType<TOutput, TInput>;
  /** the amount's checks against the wallet data, the first failure wins */
  amountChecks: (data: TData, values: TOutput) => AmountCheck[];
};

/**
 * A vault form's resolver: the schema, then the wallet data and the amount
 * checks on it. Wrap it with useLatestResolver.
 */
export const buildVaultFormResolver = <
  TInput extends FieldValues,
  TOutput extends VaultFormValues,
  TData,
>({
  formName,
  schema,
  amountChecks,
}: BuildVaultFormResolverArgs<TInput, TOutput, TData>) =>
  buildFormValidationResolver<
    TInput,
    VaultFormValidationContext<TData>,
    TOutput
  >({
    formName,
    fallbackField: 'amount' as Path<TInput>,
    schema,
    afterSchema: async (validated, { readData }) => {
      if (!readData) return walletNotConnectedResult('amount');
      let data: TData;
      try {
        data = await readData();
      } catch (error) {
        console.warn(`[${formName}] wallet data read failed`, error);
        return dataUnavailableResult(formName, 'amount');
      }
      parseOrThrow(
        amountSchema(...amountChecks(data, validated)),
        validated.amount,
      );
    },
  });
