import { z } from 'zod';

import { requiredAmount, validAmount } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultBalance,
  vaultDust,
} from 'features/earn/shared/vault-form-resolver';

import { ETH_VAULT_TOKEN_SYMBOL } from '../../consts';

import type { EthVaultWithdrawFormData } from './types';

export const ethVaultWithdrawFormResolver = buildVaultFormResolver({
  formName: 'ETHWithdrawForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({ sharesBalance }: EthVaultWithdrawFormData) => [
    validAmount(ETH_VAULT_TOKEN_SYMBOL),
    vaultDust(),
    vaultBalance(sharesBalance, ETH_VAULT_TOKEN_SYMBOL),
  ],
});
