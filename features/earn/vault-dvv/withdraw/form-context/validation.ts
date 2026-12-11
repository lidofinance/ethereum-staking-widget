import invariant from 'tiny-invariant';

import { handleResolverValidationError } from 'shared/validation';
import {
  validateEtherAmount,
  VALIDATION_CONTEXT_TIMEOUT,
  validateBigintMin,
} from 'features/earn/shared/validation';
import { awaitWithTimeout } from 'utils/await-with-timeout';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { validateVaultBalance } from 'features/earn/shared/vault-form-ui/validation';

import {
  DVVWithdrawalFormValidationContext,
  DVVWithdrawalFormValues,
} from '../types';

import type { Resolver } from 'react-hook-form';

export const DVVWithdrawalFormValidationResolver: Resolver<
  DVVWithdrawalFormValues,
  DVVWithdrawalFormValidationContext
> = async (values, context) => {
  const { amount } = values;
  try {
    invariant(context, 'must have context promise');

    // this check does not require async context and can be placed first
    // also limits async context missing edge cases on page start
    validateEtherAmount('amount', amount, TOKEN_SYMBOLS.dvsteth);

    if (!context.isWalletActive) return { values, errors: {} };

    // the context data, or a failed validation after the timeout
    const { balance } = await awaitWithTimeout(
      context.asyncContext,
      VALIDATION_CONTEXT_TIMEOUT,
    );

    // 100 wei as withdrawal minimum to avoid share conversion issues
    validateBigintMin('amount', amount, 100n, 'Amount too small');

    validateVaultBalance(amount, balance, TOKEN_SYMBOLS.dvsteth);

    return {
      values: { ...values },
      errors: {},
    };
  } catch (error) {
    return handleResolverValidationError(error, 'DVVWithdrawalForm', 'amount', {
      silent: true,
    });
  }
};
