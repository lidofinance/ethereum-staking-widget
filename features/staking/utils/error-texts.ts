/**
 * User-facing error texts by scope, then by where they show: `form` (field,
 * submit button, message box) or `modal` (the transaction modal). All are
 * functions; `token` is a display symbol, `chain` a pretty name.
 */
export const errorTexts = {
  general: {
    form: {
      /** empty on purpose: no amount only blocks submit */
      amountRequired: () => 'Enter amount',
      /** the amount input cannot produce these */
      amountInvalid: (token: string) => `${token} amount is not valid`,
      insufficientBalance: (_balance: bigint, token: string) =>
        `Insufficient ${token} balance`,
      insufficientGas: (_gasCost: bigint) => `Insufficient ETH balance for gas`,
      gasReserve: (_maxAmount: bigint) =>
        `Insufficient ETH balance for deposit and gas`,
      networkDataUnavailable: () =>
        'Could not load network data. Please try again.',
      /** the form's part of staking is off remotely, without a reason */
      unavailable: () => 'Temporarily unavailable',
      /** headline of an error too long for the submit button */
      notPossible: (operation: string) => `Not possible to ${operation}`,
    },
    modal: {
      /** a failure with nothing more specific to say */
      txFailed: () =>
        'The transaction did not complete. Check your wallet before trying again.',
      txRejected: () =>
        'You declined the request in your wallet. Try again when you’re ready.',
      quoteChanged: () => 'The rate changed. Please review and try again.',
    },
  },
  stake: {
    form: {
      stakeLimitReached: () =>
        "Staking limit reached. Please wait until it's restored",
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
  withdrawal: {
    form: {
      paused: () => 'Withdrawals are currently unavailable',
      minAmount: (min: string, token: string) =>
        `Min amount is ${min} ${token}`,
      tooManyRequests: (maxCount: number, count: number) =>
        `You can send a maximum of ${maxCount} requests per transaction. Current requests count is ${count}.`,
      lastRequestTooSmall: (missing: string) =>
        `Cannot split into valid requests as last request would be less than minimal withdrawal amount. Add ${missing} to withdrawal amount.`,
      /** more stETH than exists */
      moreThanTotalSupply: (excess: string) =>
        `That's about ${excess} more than we've got, would suggest you stake more first!`,
    },
  },
} as const;
