import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { TransactionCallbackStage as Stage } from '@lidofinance/lido-ethereum-sdk/core';
import { SendCallsError } from 'modules/web3/utils/errors';
import { earnKeys } from 'features/earn/query-keys';
import type { TxCallbackProps } from 'modules/web3/tx-flow/types';
import type { Hash, TransactionReceipt } from 'viem';
import type { TokenClaim } from '../claim-all-utils';

const mocks = vi.hoisted(() => ({
  result: vi.fn(),
  sign: vi.fn(),
  multisig: vi.fn(),
  pending: vi.fn(),
  invalidate: vi.fn(),
  perform: vi.fn(),
  aa: false,
  // Set to abort the batch at the given stage, mirroring a wallet that rejects
  // the signature (before a call id exists) or a batch that fails afterwards.
  batchError: undefined as
    { error: Error; stage: 'sign' | 'receipt' } | undefined,
  // Fails address validation, so the flow returns before any step.
  skipFlow: false,
}));
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useMemo: (fn: () => unknown) => fn(),
  useCallback: (fn: unknown) => fn,
  useRef: (value: unknown) => ({ current: value }),
  useState: (value: unknown) => [value, vi.fn()],
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}));
vi.mock('wagmi/actions', () => ({ getConnection: () => ({ chainId: 1 }) }));
vi.mock('utils', () => ({
  getErrorMessage: (error: Error) => error.message,
  ErrorMessage: { DENIED_SIG: 'rejected' },
}));
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));
vi.mock('modules/mellow-meta-vaults', () => ({
  getVaultRefetchScope: (vaultScope: readonly unknown[]) => [vaultScope],
}));
vi.mock('../../contracts', async () => ({
  getRedeemQueueWritableContract: (
    (abi) =>
    ({ token }: { token: string }) => ({
      abi,
      address:
        token === 'usdc'
          ? '0x0000000000000000000000000000000000000002'
          : '0x0000000000000000000000000000000000000003',
    })
  )((await import('modules/mellow-meta-vaults/abi')).ASYNC_REDEEM_QUEUE_ABI),
}));
vi.mock('../hooks/use-withdraw-requests', () => ({
  useUsdVaultWithdrawRequests: () => ({
    data: {
      claimableRequests: [
        { token: 'usdc', assets: 10n, timestamp: 1n },
        { token: 'usdt', assets: 20n, timestamp: 2n },
      ],
    },
  }),
}));
vi.mock('../hooks/claim-all-modal-stages', () => ({
  claimAllModalStages: () => ({
    sign: mocks.sign,
    pending: mocks.pending,
    multisig: mocks.multisig,
    result: mocks.result,
  }),
}));
vi.mock('shared/transaction-stage-modal', async () => {
  // The real flow runner, so the hook is driven exactly as useTxFlow drives
  // it: steps from callsFn, sendStep per step or one batch for AA.
  const { runTxFlow } = await import('modules/web3/tx-flow/run-tx-flow');
  const { runGuardedSubmit } =
    await import('shared/transaction-stage-modal/guarded-submit');
  const address = '0x0000000000000000000000000000000000000001';
  const sendAACalls = async (
    _calls: unknown[],
    callback: (props: TxCallbackProps) => Promise<void>,
  ) => {
    await callback({ stage: Stage.SIGN });
    if (mocks.batchError?.stage === 'sign') throw mocks.batchError.error;
    await callback({ stage: Stage.RECEIPT, callId });
    if (mocks.batchError?.stage === 'receipt') throw mocks.batchError.error;
    await callback({ stage: Stage.DONE, txHash: batchHash });
  };
  return {
    runGuardedSubmit,
    useTxSubmitTools: () => ({
      account: address,
      wagmiConfig: {},
      dispatchTransactionModal: vi.fn(),
      startTransactionRun: () => () => undefined,
      txFlow: (args: Parameters<typeof runTxFlow>[0]) =>
        runTxFlow(args, {
          isAA: mocks.aa,
          address,
          validateAddress: async () => !mocks.skipFlow,
          sendAACalls,
          isCurrent: () => true,
        }),
    }),
  };
});
vi.mock('modules/web3', () => ({
  useMainnetOnlyWagmi: () => ({ publicClientMainnet: {} }),
  useLidoSDK: () => ({
    core: { performTransaction: mocks.perform, walletClient: {}, chainId: 1 },
  }),
  applyRoundUpTxParameter: (value: bigint) => value,
}));

import { useUsdVaultWithdrawClaimAll } from '../hooks/use-withdraw-claim-all';

const callId = '0xbatchcallid';
const batchHash = '0xbatchtx';

type Callback = {
  callback: (args: {
    stage: Stage;
    payload?: Hash | TransactionReceipt;
  }) => Promise<void>;
};

const receipt = (
  transactionHash: Hash,
  status: 'success' | 'reverted' = 'success',
) => ({ status, transactionHash }) as unknown as TransactionReceipt;

// Distinct hashes per transaction, so a result linked to the wrong token or
// taken from the wrong stage is visible in the assertion.
let sent = 0;
const submittedHash = (n: number) => `0xsubmitted${n}` as Hash;
const minedHash = (n: number) => `0xmined${n}` as Hash;

const claims = async ({ callback }: Callback) => {
  const n = sent++;
  await callback({ stage: Stage.SIGN });
  await callback({ stage: Stage.RECEIPT, payload: submittedHash(n) });
  await callback({ stage: Stage.CONFIRMATION, payload: receipt(minedHash(n)) });
  await callback({ stage: Stage.DONE });
};

const reverts = async ({ callback }: Callback) => {
  const n = sent++;
  await callback({ stage: Stage.SIGN });
  await callback({ stage: Stage.RECEIPT, payload: submittedHash(n) });
  await callback({
    stage: Stage.CONFIRMATION,
    payload: receipt(minedHash(n), 'reverted'),
  });
};

const submitsToMultisig = async ({ callback }: Callback) => {
  sent++;
  await callback({ stage: Stage.SIGN });
  await callback({ stage: Stage.MULTISIG_DONE });
};

const rejects = async ({ callback }: Callback) => {
  sent++;
  await callback({ stage: Stage.SIGN });
  throw new Error('rejected');
};

// What the final screen was handed. `claims` above is the fake wallet.
const reported = () => mocks.result.mock.calls[0][0] as TokenClaim[];
const resultOptions = () => mocks.result.mock.calls[0][1];
const statuses = () => reported().map(({ status }) => status);
const hashes = () => reported().map(({ txHash }) => txHash);

// Which tokens each call of a stage put on screen, in order.
const tokensShown = (stage: Mock) =>
  stage.mock.calls.map((call) =>
    (call[0] as TokenClaim[]).map(({ token }) => token),
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.aa = false;
  mocks.batchError = undefined;
  mocks.skipFlow = false;
  sent = 0;
  mocks.perform.mockReset().mockImplementation(claims);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('sequential claims', () => {
  it('claims both tokens and links each to its own mined transaction', async () => {
    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(statuses()).toEqual(['claimed', 'claimed']);
    // Mined, not submitted: speeding up in the wallet replaces the hash.
    expect(hashes()).toEqual([minedHash(0), minedHash(1)]);
    expect(resultOptions()).toMatchObject({ error: undefined });
    // The vault reads refresh once, after the run.
    expect(mocks.invalidate).toHaveBeenCalledWith({
      queryKey: earnKeys.usdVault.all,
    });
  });

  it('labels each transaction with its position in the run', async () => {
    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(mocks.sign.mock.calls.map(([, step]) => step)).toEqual([
      'Transaction 1 of 2',
      'Transaction 2 of 2',
    ]);
  });

  it('shows only the token being claimed while a transaction is in flight', async () => {
    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    // The wallet is asked for one queue at a time, so the screens standing next
    // to it must not claim to cover the token still waiting its turn.
    expect(tokensShown(mocks.sign)).toEqual([['USDC'], ['USDT']]);
    expect(tokensShown(mocks.pending)).toEqual([['USDC'], ['USDT']]);
  });

  it('leaves the second token untouched when the first signature is rejected', async () => {
    mocks.perform.mockImplementation(rejects);

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(statuses()).toEqual(['rejected', 'not-started']);
    expect(hashes()).toEqual([undefined, undefined]);
    expect(mocks.perform).toHaveBeenCalledTimes(1);
  });

  it('keeps the first claim when the second signature is rejected', async () => {
    mocks.perform.mockImplementationOnce(claims).mockImplementation(rejects);

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(statuses()).toEqual(['claimed', 'rejected']);
    expect(hashes()).toEqual([minedHash(0), undefined]);
  });

  it('marks a reverted claim failed, links it, and stops the run', async () => {
    mocks.perform.mockImplementation(reverts);

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(statuses()).toEqual(['failed', 'not-started']);
    expect(hashes()).toEqual([minedHash(0), undefined]);
    expect(mocks.perform).toHaveBeenCalledTimes(1);
    expect(resultOptions()).toMatchObject({
      error:
        'Transaction was included into block but reverted during execution',
    });
  });
});

describe('multisig claims', () => {
  it('proposes every token to the multisig and reports it once', async () => {
    mocks.perform.mockImplementation(submitsToMultisig);

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    // Matching the wrap and withdrawal-request flows, a proposal does not stop
    // the run: "claim all" queues a proposal for every token.
    expect(mocks.perform).toHaveBeenCalledTimes(2);
    expect(mocks.multisig).toHaveBeenCalledTimes(2);
    // Nothing executed, so the per-token result must not replace that screen.
    expect(mocks.result).not.toHaveBeenCalled();
  });

  it('reports an error that follows a proposal, keeping the proposal visible', async () => {
    mocks.perform
      .mockImplementationOnce(submitsToMultisig)
      .mockImplementation(rejects);

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    // The error has to surface, and the proposed token must not be shown as
    // untouched just because it has not executed yet.
    expect(mocks.result).toHaveBeenCalledTimes(1);
    expect(statuses()).toEqual(['submitted', 'rejected']);
    expect(resultOptions()).toMatchObject({ error: 'rejected' });
  });

  it('still reports a normal result when no multisig is involved', async () => {
    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(mocks.multisig).not.toHaveBeenCalled();
    expect(mocks.result).toHaveBeenCalledTimes(1);
  });
});

describe('batch claims', () => {
  beforeEach(() => {
    mocks.aa = true;
  });

  it('claims every token in one transaction and reports the call id', async () => {
    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(statuses()).toEqual(['claimed', 'claimed']);
    expect(hashes()).toEqual([batchHash, batchHash]);
    expect(resultOptions()).toMatchObject({ callId, error: undefined });
    // A batch is one signature covering both tokens, so it shows both and has
    // no "transaction N of M" to add.
    expect(tokensShown(mocks.sign)).toEqual([['USDC', 'USDT']]);
    expect(tokensShown(mocks.pending)).toEqual([['USDC', 'USDT']]);
    expect(mocks.sign).toHaveBeenCalledWith(expect.anything(), undefined);
    expect(mocks.perform).not.toHaveBeenCalled();
  });

  it('fails every token when the batch fails, keeping the call id', async () => {
    // what useSendAACalls throws for a batch that failed after its call id
    mocks.batchError = {
      error: new SendCallsError('batch failed'),
      stage: 'receipt',
    };

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(statuses()).toEqual(['failed', 'failed']);
    expect(resultOptions()).toMatchObject({
      callId,
      error: 'batch failed',
    });
  });

  it('rejects every token when the batch signature is rejected', async () => {
    mocks.batchError = { error: new Error('rejected'), stage: 'sign' };

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(statuses()).toEqual(['rejected', 'rejected']);
    // The wallet never accepted the calls, so there is no batch to link to.
    expect(resultOptions()).toMatchObject({ callId: undefined });
  });
});

describe('flow guards', () => {
  it('shows no result when the flow returns without starting', async () => {
    mocks.skipFlow = true;

    await useUsdVaultWithdrawClaimAll().withdrawClaimAll();

    expect(mocks.result).not.toHaveBeenCalled();
    expect(mocks.sign).not.toHaveBeenCalled();
  });
});
