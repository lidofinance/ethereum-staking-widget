import type { Resolver } from 'react-hook-form';
import invariant from 'tiny-invariant';
import type {
  GGVWithdrawalFormValidationContext,
  GGVWithdrawalFormValues,
} from '../types';

import { VALIDATION_CONTEXT_TIMEOUT } from 'features/withdrawals/withdrawals-constants';

import { handleResolverValidationError } from 'shared/hook-form/validation/validation-error';
import { validateEtherAmount } from 'shared/hook-form/validation/validate-ether-amount';
import {
  validateVaultBalance,
  validateVaultCapacity,
  validateVaultMin,
} from 'features/earn/shared/vault-form-ui/validation';

import { awaitWithTimeout } from 'utils/await-with-timeout';
import { TOKEN_SYMBOLS } from 'consts/tokens';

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

    // early return
    if (!context.isWalletActive) return { values, errors: {} };

    // wait for context promise with timeout and extract relevant data
    // validation function only waits limited time for data and fails validation otherwise
    // most of the time data will already be available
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
