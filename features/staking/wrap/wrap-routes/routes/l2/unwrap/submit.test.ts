import {
  decodeFunctionData,
  encodeFunctionData,
  getAddress,
  parseAbi,
  type Hash,
} from 'viem';

import { TOKENS } from 'consts/tokens';
import { runTxFlow } from 'modules/web3/tx-flow/run-tx-flow';
import {
  aaSendCalls,
  expectOrdered,
  legacyPerformTransaction,
  sentAACalls,
} from 'shared/test-utils/tx-test-utils';

import { submitL2Unwrap } from './submit';

import type {
  AACall,
  TxFlowArgs,
  TxFlowDeps,
} from 'modules/web3/tx-flow/types';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { WrapRouteSubmitTools } from '../../../types';

vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));

const ACCOUNT = getAddress('0x00000000000000000000000000000000000000aa');
const WSTETH = getAddress('0x00000000000000000000000000000000000000ab');
const STETH = getAddress('0x00000000000000000000000000000000000000ac');
const HASH: Hash = `0x${'1'.repeat(64)}`;
const AMOUNT = 1_234_567_890_123_456_789n;
const SHOWN = 1_000_000_000_000_000_000n;
const ABI = parseAbi([
  'function approve(address spender, uint256 amount) returns (bool)',
  'function wrap(uint256 amount) returns (uint256)',
]);

type Args = { value: bigint; callback: TransactionCallback };

const sent: AACall[] = [];
let allowance = 0n;
let perform = legacyPerformTransaction();
let sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
const dispatch = vi.fn();
const retry = vi.fn();
const refreshQuote = vi.fn(async () => ({ amountOut: SHOWN, stethAmount: 0n }));

const approveTx = ({ value }: { value: bigint }) => ({
  to: WSTETH,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'approve',
    args: [STETH, value],
  }),
});
const unwrapTx = ({ value }: { value: bigint }) => ({
  to: STETH,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'wrap',
    args: [value],
  }),
});

const send = (call: AACall, callback: TransactionCallback) =>
  perform({
    account: { address: ACCOUNT },
    callback,
    getGasLimit: async () => 100_000n,
    sendTransaction: async () => {
      sent.push(call);
      return HASH;
    },
  });
const unwrap = vi.fn((args: Args) => send(unwrapTx(args), args.callback));
const getAllowance = vi.fn(async () => allowance);

const createTools = (isAA: boolean) =>
  ({
    account: ACCOUNT,
    dispatchTransactionModal: dispatch,
    txFlow: (args: TxFlowArgs) =>
      runTxFlow(args, {
        isAA,
        address: ACCOUNT,
        validateAddress: async () => true,
        sendAACalls: sendCalls as TxFlowDeps['sendAACalls'],
        isCurrent: () => true,
      }),
    lidoSDKL2: {
      l2: {
        getWstethForWrapAllowance: getAllowance,
        approveWstethForWrapPopulateTx: async (args: Args) => approveTx(args),
        approveWstethForWrap: (args: Args) =>
          send(approveTx(args), args.callback),
        wrapWstethToStethPopulateTx: async (args: Args) => unwrapTx(args),
        wrapWstethToSteth: unwrap,
      },
    },
  }) as unknown as WrapRouteSubmitTools;

const submit = (isAA: boolean) =>
  submitL2Unwrap(
    {
      amount: AMOUNT,
      tokenIn: { chainId: 10, token: TOKENS.wsteth },
      referral: null,
    },
    { quote: { amountOut: SHOWN, stethAmount: 0n }, refreshQuote, retry },
    createTools(isAA),
  );

const decoded = (isAA: boolean) =>
  (isAA ? sentAACalls(sendCalls) : sent).map(({ to, data }) => {
    const { functionName, args } = decodeFunctionData({
      abi: ABI,
      data: data as Hash,
    });
    return [to, functionName, args];
  });

const approveCall = [WSTETH, 'approve', [STETH, AMOUNT]];
const unwrapCall = [STETH, 'wrap', [AMOUNT]];
const lastAction = () => dispatch.mock.calls.at(-1)?.[0];

beforeEach(() => {
  vi.clearAllMocks();
  sent.length = 0;
  allowance = 0n;
  perform = legacyPerformTransaction();
  sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
  refreshQuote.mockResolvedValue({ amountOut: SHOWN, stethAmount: 0n });
});

describe.each([
  ['an EOA', false],
  ['a smart account', true],
])('submitL2Unwrap for %s', (_, isAA) => {
  it('approves exactly the submitted amount when short, then unwraps it', async () => {
    allowance = AMOUNT - 1n;

    await expect(submit(isAA)).resolves.toEqual({ isSuccess: true });

    expect(getAllowance).toHaveBeenCalledWith(ACCOUNT);
    expect(decoded(isAA)).toEqual([approveCall, unwrapCall]);
  });

  it('skips the approval when the allowance covers the amount', async () => {
    allowance = AMOUNT;

    await submit(isAA);

    expect(decoded(isAA)).toEqual([unwrapCall]);
    expectOrdered(refreshQuote, isAA ? sendCalls : unwrap);
  });

  it('sends nothing when the fresh quote is worse than the shown one', async () => {
    refreshQuote.mockResolvedValue({ amountOut: SHOWN - 1n, stethAmount: 0n });

    await expect(submit(isAA)).resolves.toEqual({ isSuccess: false });

    expect(sent).toEqual([]);
    expect(sendCalls).not.toHaveBeenCalled();
    expect(lastAction().type).toBe('error');
  });

  it('reports a rejection and offers a retry', async () => {
    perform = legacyPerformTransaction('rejected');
    sendCalls = aaSendCalls({
      callId: '0xcall',
      txHash: HASH,
      failWith: new Error('User rejected the request'),
    });

    await expect(submit(isAA)).resolves.toEqual({ isSuccess: false });

    expect(sent).toEqual([]);
    expect(lastAction().bottomCTA.props.onClick).toBe(retry);
  });
});
