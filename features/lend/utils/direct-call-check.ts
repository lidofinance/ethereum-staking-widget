import {
  dryRunLendCall,
  type LendCall,
  type LendCheckPhase,
} from 'modules/lend';
import { TxWouldRevertError } from 'modules/web3';

import type { Address, PublicClient } from 'viem';

export const CHECK_UNAVAILABLE =
  'Could not check the transaction. Try again in a moment.';

type DirectCallCheckArgs = {
  publicClient: PublicClient;
  account: Address;
  call: LendCall;
  tokenSymbol?: string;
  phase: LendCheckPhase;
};

/**
 * Runs a call that stands in for the one a flow sends after its steps, and
 * throws when it does not pass. Before the steps a node that does not
 * answer stops the flow too: a step is not sent for a call that was not
 * checked. Before the call itself it does not: the steps are sent, and the
 * flow runs the real call next.
 */
export const assertDirectCallPasses = async ({
  phase,
  ...call
}: DirectCallCheckArgs) => {
  const dryRun = await dryRunLendCall(call);
  if (dryRun.status === 'reverted')
    throw new TxWouldRevertError(dryRun.message);
  if (dryRun.status === 'unchecked' && phase === 'beforeSteps')
    throw new TxWouldRevertError(CHECK_UNAVAILABLE);
};
