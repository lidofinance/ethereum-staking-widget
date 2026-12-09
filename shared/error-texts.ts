/**
 * User-facing error texts any form shows, by where they show: `form` (field,
 * submit button, message box) or `modal` (the transaction modal). All are
 * functions; `token` is a display symbol
 */
export const generalErrorTexts = {
  form: {
    /** blocks submit, the field stays unmarked */
    amountRequired: () => 'Enter amount',
    /** the amount input cannot produce these */
    amountInvalid: (token: string) => `${token} amount is not valid`,
    insufficientBalance: (_balance: bigint, token: string) =>
      `Insufficient ${token} balance`,
    insufficientGas: (_gasCost: bigint) => `Insufficient ETH balance for gas`,
    gasReserve: (_maxAmount: bigint) =>
      `Insufficient ETH balance for deposit and gas`,
    networkDataUnavailable: () =>
      'Could not load network data. Please try again',
    /** the form is off remotely, without a reason */
    unavailable: () => 'Temporarily unavailable',
    /** headline of an error too long for the submit button */
    notPossible: (operation: string) => `Not possible to ${operation}`,
  },
  modal: {
    /** a failure with nothing more specific to say */
    txFailed: () => 'Check your wallet before trying again',
    txRejected: () =>
      'You declined the request in your wallet. Try again when you’re ready',
    quoteChanged: () => 'The rate changed. Please review and try again',
  },
};
