import { z } from 'zod';

import { requiredAmount, validAmount, withinBalance } from 'shared/validation';
import {
  buildVaultFormResolver,
  vaultRoundingMinimum,
} from 'features/earn/shared/vault-form-resolver';

import { ETH_VAULT_DEPOSIT_TOKEN_SYMBOLS_FORM } from '../../consts';

import type { ETHDepositFormData } from './types';

const { eth, weth, wsteth, steth } = ETH_VAULT_DEPOSIT_TOKEN_SYMBOLS_FORM;

export const ethVaultDepositFormResolver = buildVaultFormResolver({
  formName: 'ETHDepositForm',
  schema: z.object({
    amount: requiredAmount(),
    token: z.enum([eth, weth, wsteth, steth]),
    referral: z.string().nullable(),
  }),
  amountChecks: ({ balances }: ETHDepositFormData, { token }) => [
    validAmount(token),
    // eth/stETH/wstETH conversion on chain rounds dust to zero
    vaultRoundingMinimum(),
    withinBalance(balances[token], token),
  ],
});
