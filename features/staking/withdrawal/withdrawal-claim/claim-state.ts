import { isAddressEqual, type Address } from 'viem';

import type { TransactionManagerState } from 'modules/web3';

import type { WithdrawalRequests } from '../requests';
import type { RequestSelection } from './selection';

/** how a claim is found among the app's transactions */
export const CLAIM_KIND = 'withdrawal-claim';

type ClaimScope = { chainId: number; address?: Address };

/** a claim of the account's requests on `chainId` is in the wallet or on the network */
export const isClaimPending = (
  { transactions }: TransactionManagerState,
  { chainId, address }: ClaimScope,
) => {
  if (!address) return false;
  for (const tx of transactions.values()) {
    if (
      tx.status === 'pending' &&
      tx.kind === CLAIM_KIND &&
      tx.chainId === chainId &&
      tx.from &&
      isAddressEqual(tx.from, address)
    ) {
      return true;
    }
  }
  return false;
};

/**
 * The requests as they read once the claim landed, before a read shows it:
 * otherwise the claimed ones look claimable again. The totals drop what
 * was claimed (they also count requests past the shown ones)
 */
export const withoutClaimed = (
  data: WithdrawalRequests,
  claimed: RequestSelection,
): WithdrawalRequests => {
  const left = data.sortedClaimableRequests.filter(
    ({ stringId }) => !claimed.has(stringId),
  );
  const gone = data.sortedClaimableRequests.length - left.length;
  if (gone === 0) return data;

  let eth = 0n;
  let steth = 0n;
  for (const request of data.sortedClaimableRequests) {
    if (!claimed.has(request.stringId)) continue;
    eth += request.claimableEth;
    steth += request.amountOfStETH;
  }
  return {
    ...data,
    sortedClaimableRequests: left,
    readyCount: data.readyCount - gone,
    claimedCount: data.claimedCount - gone,
    claimableAmountOfETH: data.claimableAmountOfETH - eth,
    claimableAmountOfStETH: data.claimableAmountOfStETH - steth,
  };
};
