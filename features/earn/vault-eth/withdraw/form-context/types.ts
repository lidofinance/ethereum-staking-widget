export type EthVaultWithdrawFormValues = {
  amount: bigint | null;
};

export type EthVaultWithdrawFormValidatedValues = {
  amount: bigint;
};

/** what the amount checks read */
export type EthVaultWithdrawFormData = {
  sharesBalance: bigint;
};
