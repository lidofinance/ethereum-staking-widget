import { erc20Abi, getContract, type Address, type PublicClient } from 'viem';

import { LEND_VAULT_ABI } from '../abi';

import type { LendMarket } from '../deployments';

// a figure that cannot be read is left out, the others stay
const toUndefined = () => undefined;

type ReadWalletArgs = {
  publicClient: PublicClient;
  market: LendMarket;
  account: Address;
  blockNumber: bigint;
};

/**
 * What the lender forms of a market show of the account, at the block of
 * the market snapshot. Every figure is read by itself: one that fails is
 * undefined and the others stay. Allowances are not here: a transaction
 * reads the ones it needs right before it is sent.
 */
export const readLendWallet = async ({
  publicClient,
  market,
  account,
  blockNumber,
}: ReadWalletArgs) => {
  const atBlock = { blockNumber };
  const vault = getContract({
    abi: LEND_VAULT_ABI,
    address: market.vault,
    client: publicClient,
  }).read;

  const [nativeBalance, loanBalance, maxWithdraw, maxRedeem] =
    await Promise.all([
      publicClient
        .getBalance({ address: account, blockNumber })
        .catch(toUndefined),
      publicClient
        .readContract({
          address: market.loanToken,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [account],
          blockNumber,
        })
        .catch(toUndefined),
      vault.maxWithdraw([account], atBlock).catch(toUndefined),
      vault.maxRedeem([account], atBlock).catch(toUndefined),
    ]);

  // nothing was read: the query fails and tries again
  if (
    [nativeBalance, loanBalance, maxWithdraw, maxRedeem].every(
      (value) => value === undefined,
    )
  )
    throw new Error('Lend: the wallet read failed');

  return {
    blockNumber,
    balances: { native: nativeBalance, loanToken: loanBalance },
    // what the account can take out of the vault now, in assets and in shares
    maxWithdraw,
    maxRedeem,
  };
};

export type LendWalletSnapshot = Awaited<ReturnType<typeof readLendWallet>>;
