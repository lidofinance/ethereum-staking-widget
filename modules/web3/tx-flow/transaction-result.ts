import { ErrorMessage, getError } from 'utils/getErrorMessage';

import type { TransactionResult } from '../transaction-manager';
import { TxSettledError, TxStaleError } from '../utils/errors';
import type { TxFlowResult } from './types';

/** how a flow that threw ended */
export const resultOfError = (error: unknown): TransactionResult => {
  // the tx landed; what failed came after it
  if (error instanceof TxSettledError) return 'success';
  if (error instanceof TxStaleError) return 'aborted';
  return getError(error) === ErrorMessage.DENIED_SIG ? 'rejected' : 'error';
};

/** how a flow that resolved ended: what landed first, then why it stopped */
export const resultOfFlow = (
  flow: TxFlowResult<unknown>,
): TransactionResult => {
  if (flow.isSuccess) return 'success';
  if (flow.error !== undefined) return resultOfError(flow.error);
  return flow.isAborted ? 'aborted' : 'error';
};
