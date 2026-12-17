import { keyBy } from './define-query-keys';

import type { Address } from 'viem';

/** the chain a read runs on */
export type ChainArgs = { chainId: number };

/** the account a read is about: a key with it is a wallet read */
export type AccountArgs = { account: Address };

export type WalletArgs = ChainArgs & AccountArgs;

type NoExtraArgs = Record<never, never>;

/** `limit: keyByChain()`; extra args: `keyByChain<{ token: Token }>()` */
export const keyByChain = <Extra extends object = NoExtraArgs>() =>
  keyBy<ChainArgs & Extra>();

export const keyByAccount = <Extra extends object = NoExtraArgs>() =>
  keyBy<AccountArgs & Extra>();

export const keyByWallet = <Extra extends object = NoExtraArgs>() =>
  keyBy<WalletArgs & Extra>();
