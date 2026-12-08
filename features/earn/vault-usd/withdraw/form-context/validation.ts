import { maxUint256 } from 'viem';
import invariant from 'tiny-invariant';

import {
  VALIDATION_CONTEXT_TIMEOUT,
  validateBigintMin,
} from 'features/earn/shared/validation';
import {
  handleResolverValidationError,
  ValidationError,
} from 'shared/validation';
import { validateVaultBalance } from 'features/earn/shared/vault-form-ui/validation';
import { awaitWithTimeout } from 'utils/await-with-timeout';

import { USD_VAULT_TOKEN_SYMBOL } from '../../consts';

import type { Resolver } from 'react-hook-form';
import type {
  UsdVaultWithdrawFormValidationContext,
  UsdVaultWithdrawFormValues,
} from './types';

const validateUsdAmount: (
  field: string,
  amount: bigint | undefined | null,
  token: string,
) => asserts amount is bigint = (field, amount, token) => {
  if (amount == null) throw new ValidationError(field, '');

  if (amount <= 0n)
    throw new ValidationError(field, `Enter ${token} ${field} greater than 0`);

  if (amount > maxUint256)
    throw new ValidationError(field, `${token} ${field} is not valid`);
};

export const UsdVaultWithdrawFormValidationResolver: Resolver<
  UsdVaultWithdrawFormValues,
  UsdVaultWithdrawFormValidationContext
> = async (values, context) => {
  const { amount } = values;
  const token = USD_VAULT_TOKEN_SYMBOL;
  try {
    invariant(context, 'must have context promise');

    // this check does not require async context and can be placed first
    // also limits async context missing edge cases on page start
    validateUsdAmount('amount', amount, token);

    if (!context.isWalletActive) return { values, errors: {} };

    // the context data, or a failed validation after the timeout
    const awaitedContext = await awaitWithTimeout(
      context.asyncContext,
      VALIDATION_CONTEXT_TIMEOUT,
    );

    // prevents problems with conversion
    validateBigintMin('amount', amount, 100n, `Amount too small`);

    const { balance } = awaitedContext[token];

    validateVaultBalance(amount, balance, 'earnUSD');

    return {
      values: { ...values },
      errors: {},
    };
  } catch (error) {
    return handleResolverValidationError(error, 'USDWithdrawForm', 'amount', {
      silent: true,
    });
  }
};
