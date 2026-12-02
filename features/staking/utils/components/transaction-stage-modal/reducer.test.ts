import { describe, expect, it } from 'vitest';

import {
  initialTransactionModalState,
  transactionModalReducer,
} from './reducer';

const loading = { type: 'loading' as const, title: 'Confirm staking' };
const prompt = { type: 'prompt' as const, title: 'Continue?' };

describe('transactionModalReducer reopen', () => {
  it('shows the closed stage again', () => {
    const opened = transactionModalReducer(
      initialTransactionModalState,
      loading,
    );
    const closed = transactionModalReducer(opened, { type: 'close' });
    expect(transactionModalReducer(closed, { type: 'reopen' })).toEqual({
      open: true,
      view: loading,
    });
  });

  it('does nothing before any stage', () => {
    expect(
      transactionModalReducer(initialTransactionModalState, { type: 'reopen' }),
    ).toBe(initialTransactionModalState);
  });

  it('does not bring back an answered question', () => {
    const closed = transactionModalReducer(
      transactionModalReducer(initialTransactionModalState, prompt),
      { type: 'close' },
    );
    expect(transactionModalReducer(closed, { type: 'reopen' })).toBe(closed);
  });
});
