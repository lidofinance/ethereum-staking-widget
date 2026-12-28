import type { UsdWithdrawTokenSymbol } from '../../types';

export type UsdVaultWithdrawFormValues = {
  amount: null | bigint;
  token: UsdWithdrawTokenSymbol;
};

export type UsdVaultWithdrawFormValidatedValues = {
  amount: bigint;
  token: UsdWithdrawTokenSymbol;
};

/** what the amount checks read */
export type UsdVaultWithdrawFormData = {
  sharesBalance: bigint;
};
