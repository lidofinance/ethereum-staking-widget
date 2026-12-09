import invariant from 'tiny-invariant';

import {
  VALIDATION_CONTEXT_TIMEOUT,
  validateEtherAmount,
} from 'features/earn/shared/validation';
import { handleResolverValidationError } from 'shared/validation';
import {
  validateVaultBalance,
  validateVaultCapacity,
  validateVaultMin,
} from 'features/earn/shared/vault-form-ui/validation';
import { awaitWithTimeout } from 'utils/await-with-timeout';
import { TOKEN_SYMBOLS } from 'consts/tokens';

import type { Resolver } from 'react-hook-form';
import type {
  GGVWithdrawalFormValidationContext,
  GGVWithdrawalFormValues,
} from '../types';

export const GGVWithdrawalFormValidationResolver: Resolver<
  GGVWithdrawalFormValues,
  GGVWithdrawalFormValidationContext
> = async (values, context) => {
  const { amount } = values;
  try {
    invariant(context, 'must have context promise');

    // this check does not require async context and can be placed first
    // also limits async context missing edge cases on page start
    validateEtherAmount('amount', amount, TOKEN_SYMBOLS.gg);

    if (!context.isWalletActive) return { values, errors: {} };

    // the context data, or a failed validation after the timeout
    const { balance, maxWithdrawal, minWithdrawal } = await awaitWithTimeout(
      context.asyncContext,
      VALIDATION_CONTEXT_TIMEOUT,
    );

    validateVaultMin(amount, minWithdrawal, TOKEN_SYMBOLS.gg);

    validateVaultBalance(amount, balance, TOKEN_SYMBOLS.gg);

    if (maxWithdrawal) {
      validateVaultCapacity(
        amount,
        maxWithdrawal,
        TOKEN_SYMBOLS.gg,
        'withdraw',
      );
    }

    return {
      values: { ...values },
      errors: {},
    };
  } catch (error) {
    return handleResolverValidationError(error, 'GGVWithdrawalForm', 'amount', {
      silent: true,
    });
  }
};
