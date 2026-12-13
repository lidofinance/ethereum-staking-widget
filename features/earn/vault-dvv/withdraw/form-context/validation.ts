import { z } from 'zod';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { requiredAmount, validAmount, withinBalance } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultRoundingMinimum,
} from 'features/earn/shared/vault-form-resolver';

import type { DVVWithdrawalFormData } from '../types';

export const dvvWithdrawalFormResolver = buildVaultFormResolver({
  formName: 'DVVWithdrawalForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({ sharesBalance }: DVVWithdrawalFormData) => [
    validAmount(TOKEN_SYMBOLS.dvsteth),
    vaultRoundingMinimum(),
    withinBalance(sharesBalance, TOKEN_SYMBOLS.dvsteth),
  ],
});
