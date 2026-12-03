import { describe, expect, it, vi } from 'vitest';
import { UserRejectedRequestError } from 'viem';

// the error classes the error texts read from the barrel
vi.mock('modules/web3', async () => await import('../utils/errors'));

import {
  TxSentDataUnavailableError,
  TxSettledError,
  TxStaleError,
} from '../utils/errors';
import { resultOfError, resultOfFlow } from './transaction-result';
import type { TxFlowResult } from './types';

const flow = (
  flags: Partial<TxFlowResult<unknown>>,
): TxFlowResult<unknown> => ({
  ctx: { stepId: undefined, calls: [], status: {}, isAA: false, data: null },
  isSuccess: false,
  isInterrupted: false,
  isAborted: false,
  ...flags,
});

describe('resultOfError', () => {
  it('reads a wallet rejection as rejected', () => {
    expect(resultOfError(new UserRejectedRequestError(new Error('no')))).toBe(
      'rejected',
    );
  });

  it('reads a stale flow as aborted', () => {
    expect(resultOfError(new TxStaleError())).toBe('aborted');
  });

  it('reads a settled tx as a success, whatever failed after it', () => {
    expect(resultOfError(new TxSettledError(new Error('read')))).toBe(
      'success',
    );
  });

  it('reads anything else as an error', () => {
    expect(resultOfError(new Error('rpc'))).toBe('error');
    expect(
      resultOfError(new TxSentDataUnavailableError(new Error('rpc'))),
    ).toBe('error');
  });
});

describe('resultOfFlow', () => {
  it('reads what landed first', () => {
    expect(resultOfFlow(flow({ isSuccess: true, isAborted: true }))).toBe(
      'success',
    );
  });

  it('reads the reported failure', () => {
    const rejected = new UserRejectedRequestError(new Error('no'));
    expect(resultOfFlow(flow({ error: rejected }))).toBe('rejected');
    expect(resultOfFlow(flow({ error: new Error('rpc') }))).toBe('error');
  });

  it('reads a flow stopped without a failure as aborted', () => {
    expect(resultOfFlow(flow({ isAborted: true }))).toBe('aborted');
  });
});
