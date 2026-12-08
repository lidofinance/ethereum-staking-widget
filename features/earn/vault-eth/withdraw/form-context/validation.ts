import invariant from 'tiny-invariant';

import {
  VALIDATION_CONTEXT_TIMEOUT,
  validateEtherAmount,
  validateBigintMin,
} from 'features/earn/shared/validation';
import { handleResolverValidationError } from 'shared/validation';
import { validateVaultBalance } from 'features/earn/shared/vault-form-ui/validation';
import { awaitWithTimeout } from 'utils/await-with-timeout';

import { ETH_VAULT_TOKEN_SYMBOL } from '../../consts';

import type { Resolver } from 'react-hook-form';
import type {
  EthVaultWithdrawFormValidationContext,
  EthVaultWithdrawFormValues,
} from './types';

export const EthVaultWithdrawFormValidationResolver: Resolver<
  EthVaultWithdrawFormValues,
  EthVaultWithdrawFormValidationContext
> = async (values, context) => {
  const { amount } = values;
  const token = ETH_VAULT_TOKEN_SYMBOL;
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

    // prevents problems with conversion
    validateBigintMin('amount', amount, 100n, `Amount too small`);

    const { balance } = awaitedContext[token];

    validateVaultBalance(amount, balance, 'earnETH');

    return {
      values: { ...values },
      errors: {},
    };
  } catch (error) {
    return handleResolverValidationError(error, 'ETHWithdrawForm', 'amount', {
      silent: true,
    });
  }
};
