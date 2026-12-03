import { describe, expect, it } from 'vitest';

import {
  initialTransactionModalState,
  transactionModalReducer,
  type TransactionModalReducerAction,
  type TransactionModalState,
} from './reducer';

const loading = { type: 'loading' as const, title: 'Confirm staking' };
const prompt = { type: 'prompt' as const, title: 'Continue?' };

const apply = (...actions: TransactionModalReducerAction[]) =>
  actions.reduce<TransactionModalState>(
    transactionModalReducer,
    initialTransactionModalState,
  );

describe('transactionModalReducer reopen', () => {
  it("shows the run's closed stage again", () => {
    const closed = apply({ type: 'runStart' }, loading, { type: 'close' });
    expect(transactionModalReducer(closed, { type: 'reopen' })).toMatchObject({
      open: true,
      view: loading,
    });
  });

  it('does nothing before any stage', () => {
    const started = apply({ type: 'runStart' });
    expect(transactionModalReducer(started, { type: 'reopen' })).toBe(started);
  });

  it('does not bring back an answered question', () => {
    const closed = apply({ type: 'runStart' }, prompt, { type: 'close' });
    expect(transactionModalReducer(closed, { type: 'reopen' })).toBe(closed);
  });

  it('does not bring back a stage of an ended run', () => {
    const ended = apply(
      { type: 'runStart' },
      loading,
      { type: 'close' },
      {
        type: 'runEnd',
      },
    );
    expect(transactionModalReducer(ended, { type: 'reopen' })).toBe(ended);
  });
});

describe('transactionModalReducer runs', () => {
  it("forgets the last run's closed stage when a run starts", () => {
    const next = apply(
      { type: 'runStart' },
      loading,
      { type: 'close' },
      { type: 'runEnd' },
      { type: 'runStart' },
    );
    expect(next.view).toBeNull();
    expect(transactionModalReducer(next, { type: 'reopen' })).toBe(next);
  });

  it('keeps an open stage (Try again) until the new run shows its own', () => {
    const retried = apply(
      { type: 'runStart' },
      { type: 'error', title: 'Failed' },
      { type: 'runEnd' },
      { type: 'runStart' },
    );
    expect(retried).toMatchObject({
      open: true,
      view: { type: 'error', title: 'Failed' },
    });
  });

  it('stays on while an overlapping run is on', () => {
    const state = apply(
      { type: 'runStart' },
      { type: 'runStart' },
      loading,
      { type: 'close' },
      { type: 'runEnd' },
    );
    expect(transactionModalReducer(state, { type: 'reopen' }).open).toBe(true);
  });
});
