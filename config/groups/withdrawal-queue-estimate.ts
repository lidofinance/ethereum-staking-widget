// Fallback gas for a withdrawal request transaction: the first request carries the fixed cost
// (token transfer, owner bookkeeping, permit), each further request only its own cost.
// Measured under the Amsterdam gas schedule with eth_estimateGas on Sepolia, plus ~15% headroom.
export const WITHDRAWAL_QUEUE_REQUEST_FALLBACK_GAS = {
  permit: {
    steth: { first: 1_200_000n, next: 550_000n },
    wsteth: { first: 1_250_000n, next: 580_000n },
  },
  approved: {
    steth: { first: 1_030_000n, next: 550_000n },
    wsteth: { first: 1_110_000n, next: 580_000n },
  },
} as const;

export const WITHDRAWAL_QUEUE_CLAIM_GAS_LIMIT_DEFAULT = 89_818n;
