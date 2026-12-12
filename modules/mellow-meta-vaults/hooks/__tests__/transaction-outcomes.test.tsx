import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TransactionCallbackStage } from '@lidofinance/lido-ethereum-sdk/core';
import type { TxFlowArgs } from 'modules/web3/tx-flow/types';
import {
  ASYNC_REDEEM_QUEUE_ABI,
  DEPOSIT_QUEUE_ABI,
  VAULT_ABI,
} from '../../abi';

const state = vi.hoisted(() => ({
  allowed: true,
  current: true,
  perform: vi.fn(),
  dispatch: vi.fn(),
}));
const ACCOUNT = '0x0000000000000000000000000000000000000001';
vi.mock('modules/web3', async (importOriginal) => ({
  ...(await importOriginal<typeof import('modules/web3')>()),
  applyRoundUpTxParameter: (value: bigint) => value,
}));
vi.mock('shared/transaction-stage-modal', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('shared/transaction-stage-modal')>();
  const { runTxFlow } = await import('modules/web3/tx-flow/run-tx-flow');
  return {
    ...actual,
    useTxSubmitTools: () => ({
      account: ACCOUNT,
      txFlow: (args: TxFlowArgs) =>
        runTxFlow(args, {
          address: ACCOUNT,
          isAA: false,
          validateAddress: async () => state.allowed,
          isCurrent: () => state.current,
          sendAACalls: vi.fn(),
        }),
      lidoSDK: { core: { chainId: 1, performTransaction: state.perform } },
      wagmiConfig: {},
      dispatchTransactionModal: state.dispatch,
      dispatchAsyncModal: vi.fn(),
      startTransactionRun: () => () => undefined,
    }),
  };
});
vi.mock('wagmi/actions', () => ({ getConnection: () => ({ chainId: 1 }) }));
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));

import { useDepositCancel } from '../use-deposit-cancel';
import { useDepositClaim } from '../use-deposit-claim';
import { useWithdrawClaim } from '../use-withdraw-claim';
import { useWithdrawClaimAll } from '../use-withdraw-claim-all';

// A step flow encodes its calls even when they are sent one by one, so the
// fake contract carries every ABI the operations call into
const queue = {
  address: ACCOUNT,
  abi: [...VAULT_ABI, ...DEPOSIT_QUEUE_ABI, ...ASYNC_REDEEM_QUEUE_ABI],
  estimateGas: {},
  write: {},
};
const options = { refetchScope: [['vault']] };
const operations = [
  [
    'vault deposit claim',
    () => {
      const { claim } = useDepositClaim({
        ...options,
        vault: queue as never,
        willReceiveToken: 'earnETH',
      });
      return () => claim(1n);
    },
  ],
  [
    'vault deposit cancel',
    () => {
      const { cancel } = useDepositCancel({
        ...options,
        depositQueueGetter: () => queue as never,
      });
      return () => cancel(1n, 'usdc');
    },
  ],
  [
    'vault withdrawal claim',
    () => {
      const { withdrawClaim } = useWithdrawClaim({
        ...options,
        redeemQueue: queue as never,
        token: 'usdc',
      });
      return () => withdrawClaim({ amount: 1n, timestamp: 1 });
    },
  ],
  [
    'vault withdrawal claim all',
    () => {
      const { withdrawClaimAll } = useWithdrawClaimAll({
        ...options,
        redeemQueue: queue as never,
        token: 'usdc',
        claimableRequests: [{ assets: 1n, timestamp: 1n }] as never,
      });
      return withdrawClaimAll;
    },
  ],
] as const;

const renderOperation = (useOperation: () => () => Promise<boolean>) => {
  let operation!: () => Promise<boolean>;
  const Probe = () => {
    operation = useOperation();
    return null;
  };
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <Probe />
    </QueryClientProvider>,
  );
  return operation;
};

// the types of the dispatched modal stages, in order
const stageTypes = () =>
  state.dispatch.mock.calls.map(
    ([action]) => (action as { type: string }).type,
  );

beforeEach(() => {
  vi.clearAllMocks();
  state.allowed = true;
  state.current = true;
  state.perform.mockImplementation(async ({ callback }) => {
    await callback({
      stage: TransactionCallbackStage.CONFIRMATION,
      payload: { status: 'success' },
    });
    await callback({ stage: TransactionCallbackStage.DONE });
  });
});

describe.each(operations)('%s outcome', (_name, useOperation) => {
  it('keeps a settled transaction successful when its confirmation read fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      state.perform.mockImplementationOnce(async ({ callback }) => {
        await callback({
          stage: TransactionCallbackStage.CONFIRMATION,
          payload: { status: 'success' },
        });
        throw new Error('confirmation read failed');
      });
      await expect(renderOperation(useOperation)()).resolves.toBe(true);
      // the tx landed, so the modal shows success, not the read error
      expect(stageTypes().at(-1)).toBe('success');
    } finally {
      log.mockRestore();
    }
  });

  it.each(['address rejected', 'superseded'])(
    'does not report success when %s',
    async (reason) => {
      state.allowed = reason !== 'address rejected';
      state.current = reason !== 'superseded';
      await expect(renderOperation(useOperation)()).resolves.toBe(false);
      expect(state.perform).not.toHaveBeenCalled();
      expect(stageTypes()).not.toContain('success');
    },
  );

  it('reports a settled transaction as success', async () => {
    await expect(renderOperation(useOperation)()).resolves.toBe(true);
    expect(stageTypes().filter((type) => type === 'success')).toHaveLength(1);
  });
});
