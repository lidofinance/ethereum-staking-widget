import type { ApprovalWallet } from '../../types';

/** how a request gets its allowance */
export type ApprovalKind =
  /** an approve call in the same atomic batch (AA wallets) */
  | 'batch'
  /** a gasless ERC-2612 permit signed with the request (EOAs) */
  | 'permit'
  /** an approve transaction of its own (contracts, or by choice) */
  | 'transaction';

/** the one allowance rule, shared by the label and submit;
 * `isForceAllowance`: an approve transaction was chosen over a permit */
export const getApprovalKind = (
  { isAA, canSignPermit }: ApprovalWallet,
  isForceAllowance: boolean,
): ApprovalKind => {
  if (isAA) return 'batch';
  return canSignPermit && !isForceAllowance ? 'permit' : 'transaction';
};
