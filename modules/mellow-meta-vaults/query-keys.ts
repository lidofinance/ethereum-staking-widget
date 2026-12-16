import { defineQueryKeys, keyBy, keyByAccount } from 'modules/query';

import type { Address } from 'viem';

type VaultArgs = { vault: Address };

type CollectArgs = VaultArgs & { collector: Address };

/** a withdrawal preview; `null` while the form has no amount */
type PreviewWithdrawArgs = {
  collector: Address;
  redeemQueue: Address;
  amount: string | null | undefined;
};

/** a deposit preview; `null` amount and token while the form has no amount */
type PreviewDepositArgs = {
  collector: Address;
  depositQueue: Address;
  amount: string | null | undefined;
  token: string | null | undefined;
};

// one scope for every vault: the vault's contracts are in the args
export const mellowMetaVaultsKeys = defineQueryKeys('mellowMetaVaults', {
  totals: keyBy<CollectArgs>(),
  activeFees: keyBy<VaultArgs>(),
  previewWithdraw: keyBy<PreviewWithdrawArgs>(),
  depositRequests: keyByAccount<CollectArgs>(),
  depositRequest: keyByAccount<{ depositQueue: Address; token: string }>(),
  previewDeposit: keyByAccount<PreviewDepositArgs>(),
  withdrawRequests: keyByAccount<{ redeemQueue: Address }>(),
});
