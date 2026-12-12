export type DVVWithdrawalFormValues = {
  amount: bigint | null;
};

export type DVVWithdrawalFormValidatedValues = {
  amount: bigint;
};

/** what the amount checks read */
export type DVVWithdrawalFormData = {
  sharesBalance: bigint;
};
