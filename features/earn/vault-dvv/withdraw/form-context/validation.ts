import { z } from 'zod';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { requiredAmount, validAmount } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultBalance,
  vaultDust,
} from 'features/earn/shared/vault-form-resolver';

import type { DVVWithdrawalFormData } from '../types';

export const dvvWithdrawalFormResolver = buildVaultFormResolver({
  formName: 'DVVWithdrawalForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({ sharesBalance }: DVVWithdrawalFormData) => [
    validAmount(TOKEN_SYMBOLS.dvsteth),
    vaultDust(),
    vaultBalance(sharesBalance, TOKEN_SYMBOLS.dvsteth),
  ],
});
