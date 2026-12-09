import invariant from 'tiny-invariant';

import {
  VALIDATION_CONTEXT_TIMEOUT,
  validateEtherAmount,
  validateBigintMin,
} from 'features/earn/shared/validation';
import { handleResolverValidationError } from 'shared/validation';
import { validateVaultBalance } from 'features/earn/shared/vault-form-ui/validation';
import { awaitWithTimeout } from 'utils/await-with-timeout';

import { STG_TOKEN_SYMBOL } from '../../consts';

import type { Resolver } from 'react-hook-form';
import type {
  STGWithdrawFormValidationContext,
  STGWithdrawFormValues,
} from './types';

export const STGWithdrawFormValidationResolver: Resolver<
  STGWithdrawFormValues,
  STGWithdrawFormValidationContext
> = async (values, context) => {
  const { amount } = values;
  const token = 'strETH';
  try {
    invariant(context, 'must have context promise');

    // this check does not require async context and can be placed first
    // also limits async context missing edge cases on page start
    validateEtherAmount('amount', amount, token);

    if (!context.isWalletActive) return { values, errors: {} };

    // the context data, or a failed validation after the timeout
    const awaitedContext = await awaitWithTimeout(
      context.asyncContext,
      VALIDATION_CONTEXT_TIMEOUT,
    );

    // prevents problems with strETH conversion
    validateBigintMin('amount', amount, 100n, `Amount too small`);

    const { balance } = awaitedContext[token];

    validateVaultBalance(amount, balance, STG_TOKEN_SYMBOL);

    return {
      values: { ...values },
      errors: {},
    };
  } catch (error) {
    return handleResolverValidationError(error, 'STGWithdrawForm', 'amount', {
      silent: true,
    });
  }
};
