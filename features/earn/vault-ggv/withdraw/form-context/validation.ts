import { z } from 'zod';

import { requiredAmount, validAmount } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultBalance,
  vaultCapacity,
  vaultMinimum,
} from 'features/earn/shared/vault-form-resolver';

import { GGV_TOKEN_SYMBOL } from '../../consts';

import type { GGVWithdrawalFormData } from '../types';

export const ggvWithdrawalFormResolver = buildVaultFormResolver({
  formName: 'GGVWithdrawalForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({
    sharesBalance,
    withdrawCapacity,
    minimumShares,
  }: GGVWithdrawalFormData) => [
    validAmount(GGV_TOKEN_SYMBOL),
    vaultMinimum({ limit: minimumShares, symbol: GGV_TOKEN_SYMBOL }),
    vaultBalance(sharesBalance, GGV_TOKEN_SYMBOL),
    // No limit is known while the accountant is paused. A zero capacity
    // already blocks the form with its own reason.
    ...(withdrawCapacity
      ? [
          vaultCapacity({
            limit: withdrawCapacity,
            symbol: GGV_TOKEN_SYMBOL,
            action: 'withdraw',
          }),
        ]
      : []),
  ],
});
