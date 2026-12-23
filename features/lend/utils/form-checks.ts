import { generalErrorTexts } from 'shared/error-texts';

import type { AmountCheck } from 'shared/validation';

type GasCheckArgs = {
  /** undefined when it is not read: the gas is then not checked */
  etherBalance: bigint | undefined;
  /** undefined until the transaction is priced: then it is not checked */
  gasCost: bigint | undefined;
  /** the wallet can have its gas sponsored */
  isSmartAccount: boolean;
};

/**
 * A transaction needs ETH for its gas, whatever token it moves. What is
 * not known is not checked: the wallet prices the transaction again.
 */
export const ethCoversGas =
  ({ etherBalance, gasCost = 0n, isSmartAccount }: GasCheckArgs): AmountCheck =>
  (schema) =>
    schema.refine(
      () =>
        isSmartAccount || etherBalance === undefined || gasCost <= etherBalance,
      generalErrorTexts.form.insufficientGas(gasCost),
    );
