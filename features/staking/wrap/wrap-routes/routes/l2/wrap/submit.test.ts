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

import { submitL2Wrap } from './submit';

import type {
  AACall,
  TxFlowArgs,
  TxFlowDeps,
} from 'modules/web3/tx-flow/types';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { WrapRouteSubmitTools } from '../../../types';

vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));

const ACCOUNT = getAddress('0x00000000000000000000000000000000000000aa');
const TARGET = getAddress('0x00000000000000000000000000000000000000ac');
const HASH: Hash = `0x${'1'.repeat(64)}`;
const AMOUNT = 1_234_567_890_123_456_789n;
const SHOWN = 1_000_000_000_000_000_000n;
const ABI = parseAbi(['function unwrap(uint256 amount) returns (uint256)']);

// the SDK calls this direction the stETH token unwrap
type Args = { value: bigint; callback: TransactionCallback };

const sent: AACall[] = [];
let perform = legacyPerformTransaction();
let sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
const dispatch = vi.fn();
const retry = vi.fn();
const refreshQuote = vi.fn(async () => ({ amountOut: SHOWN, stethAmount: 0n }));

const convertTx = ({ value }: { value: bigint }) => ({
  to: TARGET,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'unwrap',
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
const convert = vi.fn((args: Args) => send(convertTx(args), args.callback));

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
        unwrapStethPopulateTx: async (args: Args) => convertTx(args),
        unwrapStethToWsteth: convert,
      },
    },
  }) as unknown as WrapRouteSubmitTools;

const submit = (isAA: boolean) =>
  submitL2Wrap(
    {
      amount: AMOUNT,
      tokenIn: { chainId: 10, token: TOKENS.steth },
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

const convertCall = [TARGET, 'unwrap', [AMOUNT]];
const lastAction = () => dispatch.mock.calls.at(-1)?.[0];

beforeEach(() => {
  vi.clearAllMocks();
  sent.length = 0;
  perform = legacyPerformTransaction();
  sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
  refreshQuote.mockResolvedValue({ amountOut: SHOWN, stethAmount: 0n });
});

describe.each([
  ['an EOA', false],
  ['a smart account', true],
])('submitL2Wrap for %s', (_, isAA) => {
  it('wraps the submitted amount, without an approval', async () => {
    await expect(submit(isAA)).resolves.toEqual({ isSuccess: true });

    expect(decoded(isAA)).toEqual([convertCall]);
    expectOrdered(refreshQuote, isAA ? sendCalls : convert);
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
