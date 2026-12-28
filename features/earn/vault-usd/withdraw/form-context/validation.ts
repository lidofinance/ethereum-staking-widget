import { z } from 'zod';

import { requiredAmount, validAmount, withinBalance } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultRoundingMinimum,
} from 'features/earn/shared/vault-form-resolver';

import {
  USD_VAULT_TOKEN_SYMBOL,
  USD_VAULT_WITHDRAW_TOKEN_SYMBOLS,
} from '../../consts';

import type { UsdVaultWithdrawFormData } from './types';

export const usdVaultWithdrawFormResolver = buildVaultFormResolver({
  formName: 'USDWithdrawForm',
  schema: z.object({
    amount: requiredAmount(),
    // the payout token, it selects the redeem queue
    token: z.enum(USD_VAULT_WITHDRAW_TOKEN_SYMBOLS),
  }),
  amountChecks: ({ sharesBalance }: UsdVaultWithdrawFormData) => [
    validAmount(USD_VAULT_TOKEN_SYMBOL),
    vaultRoundingMinimum(),
    withinBalance(sharesBalance, USD_VAULT_TOKEN_SYMBOL),
  ],
});
