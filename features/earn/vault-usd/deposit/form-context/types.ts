import type { UsdDepositTokenSymbol } from '../../types';

export type USDDepositFormValues = {
  amount: null | bigint;
  token: UsdDepositTokenSymbol;
  referral: string | null;
};

export type USDDepositFormValidatedValues = {
  amount: bigint;
  token: UsdDepositTokenSymbol;
  referral: string | null;
};

/** what the amount checks read: the wallet balance of each deposit token */
export type USDDepositFormData = {
  balances: Record<UsdDepositTokenSymbol, bigint>;
};
