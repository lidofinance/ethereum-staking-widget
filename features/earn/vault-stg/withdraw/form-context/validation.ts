import { z } from 'zod';

import { requiredAmount, validAmount } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultBalance,
  vaultDust,
} from 'features/earn/shared/vault-form-resolver';

import { STG_TOKEN_SYMBOL } from '../../consts';

import type { STGWithdrawFormData } from '../types';

export const stgWithdrawFormResolver = buildVaultFormResolver({
  formName: 'STGWithdrawForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({ sharesBalance }: STGWithdrawFormData) => [
    validAmount(STG_TOKEN_SYMBOL),
    vaultDust(),
    vaultBalance(sharesBalance, STG_TOKEN_SYMBOL),
  ],
});
