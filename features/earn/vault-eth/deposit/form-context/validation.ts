import invariant from 'tiny-invariant';

import {
  VALIDATION_CONTEXT_TIMEOUT,
  validateEtherAmount,
  validateBigintMin,
} from 'features/earn/shared/validation';
import { handleResolverValidationError } from 'shared/validation';
import { validateVaultBalance } from 'features/earn/shared/vault-form-ui/validation';
import { awaitWithTimeout } from 'utils/await-with-timeout';

import type { Resolver } from 'react-hook-form';
import type {
  ETHDepositFormValidationContext,
  ETHDepositFormValues,
} from './types';

export const EthVaultDepositFormValidationResolver: Resolver<
  ETHDepositFormValues,
  ETHDepositFormValidationContext
> = async (values, context) => {
  const { amount, token } = values;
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

    // prevents problems with eth/stETH/wstETH onchain conversion
    validateBigintMin('amount', amount, 100n, `Amount too small`);

    const { balance } = awaitedContext[token];

    validateVaultBalance(amount, balance, token);

    return {
      values: { ...values },
      errors: {},
    };
  } catch (error) {
    return handleResolverValidationError(error, 'ETHDepositForm', 'amount', {
      silent: true,
    });
  }
};
