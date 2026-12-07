import type { Resolver } from 'react-hook-form';
import invariant from 'tiny-invariant';

import { VALIDATION_CONTEXT_TIMEOUT } from 'features/withdrawals/withdrawals-constants';
import { handleResolverValidationError } from 'shared/hook-form/validation/validation-error';
import { validateEtherAmount } from 'shared/hook-form/validation/validate-ether-amount';
import { validateBigintMin } from 'shared/hook-form/validation/validate-bigint-min';
import { validateVaultBalance } from 'features/earn/shared/vault-form-ui/validation';
import { awaitWithTimeout } from 'utils/await-with-timeout';
import { ETH_VAULT_TOKEN_SYMBOL } from '../../consts';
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

    // early return
    if (!context.isWalletActive) return { values, errors: {} };

    // wait for context promise with timeout and extract relevant data
    // validation function only waits limited time for data and fails validation otherwise
    // most of the time data will already be available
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
