import { encodeFunctionData, type Address, type Hash } from 'viem';

import type { TxStep } from 'modules/web3';
import type { AsyncRedeemQueueWritableContract } from 'modules/mellow-meta-vaults/types/contracts';
import type { UsdWithdrawTokenSymbol } from '../types';

export type ClaimCallOperation = {
  token: UsdWithdrawTokenSymbol;
  redeemQueue: Pick<AsyncRedeemQueueWritableContract, 'abi' | 'address'>;
  timestamps: number[];
};

// Each token's claim is its own step: one transaction per token for a wallet
// that cannot batch, one entry of the batch otherwise
export const getClaimStepId = (token: UsdWithdrawTokenSymbol) =>
  `claim-${token}`;

export type UsdVaultWithdrawClaimAmount = {
  amount: bigint;
  token: UsdWithdrawTokenSymbol;
};

export const getUsdVaultWithdrawClaimCalls = (
  receiver: Address,
  operations: ClaimCallOperation[],
): TxStep[] =>
  operations.map(({ token, redeemQueue, timestamps }) => ({
    stepId: getClaimStepId(token),
    to: redeemQueue.address,
    data: encodeFunctionData({
      abi: redeemQueue.abi,
      functionName: 'claim',
      args: [receiver, timestamps],
    }),
  }));

export type ClaimStatus =
  'not-started' | 'claimed' | 'submitted' | 'failed' | 'rejected';

export type TokenClaim = UsdVaultWithdrawClaimAmount & {
  status: ClaimStatus;
  txHash?: Hash;
};
