import { generalErrorTexts } from 'shared/error-texts';

/** User-facing error texts by scope; `chain` is a pretty name */
export const errorTexts = {
  general: generalErrorTexts,
  stake: {
    form: {
      stakeLimitReached: () =>
        'Staking limit reached. Please wait until it’s restored',
      stakeLimitExceeded: (_limit: bigint, token: string) =>
        `${token} amount exceeds current staking limit`,
      chainUnavailable: (chain: string) => `Stake is not available on ${chain}`,
      ledgerLiveUnavailable: (chain: string) =>
        `Stake is not available on ${chain}`,
      poolLimitExceeded: (_token: string, _chain: string, _liquidity: bigint) =>
        `Amount exceeds pool limit`,
      /** below the liquidity target: the pool refills soon */
      poolTemporarilyExhausted: (_token: string, _chain: string) =>
        `Amount exceeds remaining pool limit`,
      poolCapacityExceeded: (_token: string, _chain: string) =>
        `Amount exceeds total pool limit`,
    },
  },
  wrap: {
    form: {
      chainUnavailable: (chain: string) => `Wrap is not available on ${chain}`,
      ledgerLiveUnavailable: (chain: string) =>
        `Wrap is not available on ${chain}`,
    },
  },
  withdrawal: {
    form: {
      paused: () => 'Withdrawals are currently unavailable',
      minAmount: (min: string, token: string) =>
        `Min amount is ${min} ${token}`,
      tooManyRequests: (maxCount: number, count: number) =>
        `You can send a maximum of ${maxCount} requests per transaction. Current requests count is ${count}`,
      lastRequestTooSmall: (missing: string) =>
        `Cannot split into valid requests as last request would be less than minimal withdrawal amount. Add ${missing} to withdrawal amount`,
      /** more stETH than exists */
      moreThanTotalSupply: (excess: string) =>
        `That’s about ${excess} more than we’ve got, would suggest you stake more first!`,
    },
  },
} as const;
