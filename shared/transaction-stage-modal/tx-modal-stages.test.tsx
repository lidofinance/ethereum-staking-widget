import { renderToStaticMarkup } from 'react-dom/server';

import { TxSettledError, TxStaleError } from 'modules/web3';

import type { Hash } from 'viem';
import type { TransactionModalAction, TransactionModalContent } from './types';

const state = vi.hoisted(() => ({
  shown: [] as TransactionModalAction[],
}));

vi.mock('./transaction-stage-modal', () => ({
  useTransactionStageModal: () => ({
    dispatchTransactionModal: (action: TransactionModalAction) =>
      state.shown.push(action),
  }),
}));

vi.mock('modules/web3', async (importOriginal) => ({
  ...(await importOriginal<typeof import('modules/web3')>()),
  useDappStatus: () => ({ isDappActive: true, walletChainId: 1 }),
}));

import { useTxModalStages, type TxStageKit } from './tx-modal-stages';

const TX: Hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111';

// the kit a flow's stages are built from
const renderKit = () => {
  let kit: TxStageKit | undefined;
  const Probe = () => {
    useTxModalStages((stage) => {
      kit = stage;
      return {};
    });
    return null;
  };
  renderToStaticMarkup(<Probe />);
  state.shown = [];
  return kit as TxStageKit;
};

// the stages here are content, never a close
const last = () =>
  state.shown.at(-1) as
    (TransactionModalContent & { type: string }) | undefined;

describe('useTxModalStages', () => {
  it('sign: a loading stage that asks for the wallet', () => {
    renderKit().sign({ title: 'Confirm deposit', amount: 1n, symbol: 'ETH' });
    expect(last()).toMatchObject({
      type: 'loading',
      title: 'Confirm deposit',
      description: 'Proceed in your wallet',
    });
  });

  it('pending: links the sent tx', () => {
    renderKit().pending({
      title: 'Deposit in progress',
      amount: 1n,
      symbol: 'ETH',
      txHash: TX,
    });
    expect(last()).toMatchObject({
      type: 'loading',
      description: 'Awaiting block confirmation',
    });
    expect(last()?.bottomCTA).toBeTruthy();
  });

  it('success without an amount: no amount line', () => {
    renderKit().success({ title: 'Deposit successful' });
    expect(last()).toMatchObject({ type: 'success' });
    expect(last()?.subTitle).toBeFalsy();
  });

  it('failed: a flow abandoned before signing shows nothing', () => {
    renderKit().general.failed(new TxStaleError(), vi.fn());
    expect(state.shown).toHaveLength(0);
  });

  it('failed: a settled tx is reported as done, without a retry', () => {
    renderKit().general.failed(new TxSettledError(new Error('read')), vi.fn());
    expect(last()).toMatchObject({
      type: 'success',
      title: 'Transaction completed',
    });
    expect(last()?.bottomCTA).toBeFalsy();
  });

  it('failed: a retryable error offers Try again', () => {
    renderKit().general.failed(new Error('boom'), vi.fn());
    expect(last()).toMatchObject({
      type: 'error',
      title: 'Transaction failed',
    });
    expect(last()?.bottomCTA).toBeTruthy();
  });

  it('failed: no retry handler, no Try again', () => {
    renderKit().general.failed(new Error('boom'));
    expect(last()?.bottomCTA).toBeFalsy();
  });
});
