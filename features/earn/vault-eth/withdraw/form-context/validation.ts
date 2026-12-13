import { z } from 'zod';

import { requiredAmount, validAmount, withinBalance } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultRoundingMinimum,
} from 'features/earn/shared/vault-form-resolver';

import { ETH_VAULT_TOKEN_SYMBOL } from '../../consts';

import type { EthVaultWithdrawFormData } from './types';

export const ethVaultWithdrawFormResolver = buildVaultFormResolver({
  formName: 'ETHWithdrawForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({ sharesBalance }: EthVaultWithdrawFormData) => [
    validAmount(ETH_VAULT_TOKEN_SYMBOL),
    vaultRoundingMinimum(),
    withinBalance(sharesBalance, ETH_VAULT_TOKEN_SYMBOL),
  ],
});
