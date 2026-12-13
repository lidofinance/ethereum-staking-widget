import { z } from 'zod';

import { requiredAmount, validAmount, withinBalance } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultRoundingMinimum,
} from 'features/earn/shared/vault-form-resolver';

import { STG_TOKEN_SYMBOL } from '../../consts';

import type { STGWithdrawFormData } from '../types';

export const stgWithdrawFormResolver = buildVaultFormResolver({
  formName: 'STGWithdrawForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({ sharesBalance }: STGWithdrawFormData) => [
    validAmount(STG_TOKEN_SYMBOL),
    vaultRoundingMinimum(),
    withinBalance(sharesBalance, STG_TOKEN_SYMBOL),
  ],
});
