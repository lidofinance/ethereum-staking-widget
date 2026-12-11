import { z } from 'zod';

import { requiredAmount, validAmount } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultBalance,
  vaultDust,
} from 'features/earn/shared/vault-form-resolver';

import { USD_VAULT_DEPOSIT_TOKEN_SYMBOLS } from '../../consts';

import type {
  USDDepositFormData,
  USDDepositFormValidatedValues,
} from './types';

export const usdVaultDepositFormResolver = buildVaultFormResolver({
  formName: 'USDDepositForm',
  schema: z.object({
    amount: requiredAmount(),
    token: z.enum(USD_VAULT_DEPOSIT_TOKEN_SYMBOLS),
    referral: z.string().nullable(),
  }),
  amountChecks: (
    { balances }: USDDepositFormData,
    { token }: USDDepositFormValidatedValues,
  ) => [validAmount(token), vaultDust(), vaultBalance(balances[token], token)],
});
