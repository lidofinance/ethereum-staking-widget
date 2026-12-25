import { getContract, type Address, type PublicClient } from 'viem';

import { LEND_VAULT_ABI } from '../abi';
import { LEND_FALLBACK_EXIT_MAX_ITERATIONS } from '../fallback-exit-iterations';

import type { LendMarket } from '../deployments';

/** the whole deposit, or the shares an amount of the loan token costs */
export type LendFallbackExitRequest =
  { kind: 'all' } | { kind: 'assets'; assets: bigint };

/** what a fallback exit gives, as the vault answers for a block */
export type LendFallbackExit = {
  /** the shares the exit is asked to burn */
  shares: bigint;
  /** can be under `shares`: the vault burns only what it could settle */
  sharesBurned: bigint;
  /** received in the loan token */
  loanAssets: bigint;
  /** received in the collateral token */
  collateralSeized: bigint;
  /** the value of the collateral part, in the loan token */
  debtCanceled: bigint;
};

type ReadFallbackExitArgs = {
  publicClient: PublicClient;
  market: LendMarket;
  account: Address;
  request: LendFallbackExitRequest;
};

/**
 * Runs the fallback exit of the vault on the node, without sending it. What
 * it gives depends on the liquidity and the borrowers at the block, so it
 * cannot be computed in the app. Throws when the call reverts.
 */
export const readLendFallbackExit = async ({
  publicClient,
  market,
  account,
  request,
}: ReadFallbackExitArgs): Promise<LendFallbackExit> => {
  const vault = getContract({
    abi: LEND_VAULT_ABI,
    address: market.vault,
    client: publicClient,
  }).read;
  const [balance, sharesOfAmount] = await Promise.all([
    vault.balanceOf([account]),
    request.kind === 'all'
      ? undefined
      : vault.convertToShares([request.assets]),
  ]);
  // the whole balance, and never more than it
  const shares =
    sharesOfAmount !== undefined && sharesOfAmount < balance
      ? sharesOfAmount
      : balance;

  const {
    result: [sharesBurned, loanAssets, collateralSeized, debtCanceled],
  } = await publicClient.simulateContract({
    address: market.vault,
    abi: LEND_VAULT_ABI,
    functionName: 'fallbackExit',
    args: [shares, account, account, LEND_FALLBACK_EXIT_MAX_ITERATIONS],
    account,
  });
  return { shares, sharesBurned, loanAssets, collateralSeized, debtCanceled };
};
