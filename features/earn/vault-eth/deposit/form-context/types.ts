import type { EthDepositTokenSymbolForm } from '../../types';
import type { EthVaultDepositBalances } from '../hooks/use-deposit-balance';

export type ETHDepositFormValues = {
  amount: bigint | null;
  token: EthDepositTokenSymbolForm;
  referral: string | null;
};

export type ETHDepositFormValidatedValues = {
  amount: bigint;
  token: EthDepositTokenSymbolForm;
  referral: string | null;
};

/** what the amount checks read */
export type ETHDepositFormData = {
  balances: EthVaultDepositBalances;
};
