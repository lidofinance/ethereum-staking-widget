import type { ApprovalWallet } from '../../types';

import type { RequestLimits } from './requests';

/** what the request route reads for the account */
export type RequestContext = RequestLimits &
  ApprovalWallet & {
    balance: bigint;
    /** every stETH there is: more cannot be withdrawn */
    stethTotalSupply: bigint;
    isPaused: boolean;
    isBunker: boolean;
    /** what the queue may take already */
    allowance: bigint;
  };
