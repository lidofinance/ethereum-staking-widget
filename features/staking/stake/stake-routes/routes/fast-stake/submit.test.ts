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

import { submitFastStake } from './submit';

import type {
  AACall,
  TxFlowArgs,
  TxFlowDeps,
} from 'modules/web3/tx-flow/types';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { StakeRouteSubmitTools } from '../../types';

vi.mock('wagmi/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('wagmi/actions')>()),
  getPublicClient: () => ({}),
}));

const ACCOUNT = getAddress('0x00000000000000000000000000000000000000aa');
const REFERRAL = getAddress('0x00000000000000000000000000000000000000bb');
const WETH = getAddress('0x00000000000000000000000000000000000000e1');
const POOL = getAddress('0x00000000000000000000000000000000000000f1');
const HASH: Hash = `0x${'1'.repeat(64)}`;
const AMOUNT = 1_234_567_890_123_456_789n;
const SHOWN = 1_000_000_000_000_000_000n;
const ABI = parseAbi([
  'function approve(address spender, uint256 amount) returns (bool)',
  'function stake(uint256 amount, address referral, uint256 minReceive) payable',
]);

type StakeArgs = {
  amount: bigint;
  token: 'ETH' | 'WETH';
  referral: Hash;
  minReceiveAmount: bigint;
};
type Callback = { callback: TransactionCallback };

const sent: AACall[] = [];
let allowance = 0n;
let perform = legacyPerformTransaction();
let sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
const dispatch = vi.fn();
const retry = vi.fn();
const refreshQuote = vi.fn(async () => ({ amountOut: SHOWN }));

const approveTx = ({ amount }: { amount: bigint }) => ({
  to: WETH,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'approve',
    args: [POOL, amount],
  }),
});
const stakeTx = ({ amount, token, referral, minReceiveAmount }: StakeArgs) => ({
  to: POOL,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'stake',
    args: [amount, referral, minReceiveAmount],
  }),
  value: token === 'ETH' ? amount : 0n,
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
const approve = vi.fn((args: { amount: bigint } & Callback) =>
  send(approveTx(args), args.callback),
);
const stake = vi.fn((args: StakeArgs & Callback) =>
  send(stakeTx(args), args.callback),
);
const getAllowance = vi.fn(async () => allowance);

const createTools = (isAA: boolean) =>
  ({
    account: ACCOUNT,
    wagmiConfig: {},
    dispatchTransactionModal: dispatch,
    txFlow: (args: TxFlowArgs) =>
      runTxFlow(args, {
        isAA,
        address: ACCOUNT,
        validateAddress: async () => true,
        sendAACalls: sendCalls as TxFlowDeps['sendAACalls'],
        isCurrent: () => true,
      }),
    lidoSDK: {},
    lidoSDKL2: {
      l2Stake: {
        getWethAllowanceForFastStake: getAllowance,
        approveWethForFastStakePopulateTx: async (args: { amount: bigint }) =>
          approveTx(args),
        approveWethForFastStake: approve,
        fastStakeEthPopulateTx: async (args: StakeArgs) => stakeTx(args),
        fastStakeEth: stake,
      },
    },
  }) as unknown as StakeRouteSubmitTools;

const submit = (isAA: boolean, token: string = TOKENS.eth) =>
  submitFastStake(
    {
      amount: AMOUNT,
      tokenIn: { chainId: 10, token },
      tokenOut: { chainId: 10, token: TOKENS.wsteth },
      referral: REFERRAL,
    },
    { quote: { amountOut: SHOWN }, refreshQuote, retry },
    createTools(isAA),
  );

const decoded = (isAA: boolean) =>
  (isAA ? sentAACalls(sendCalls) : sent).map(({ to, data, value = 0n }) => {
    const { functionName, args } = decodeFunctionData({
      abi: ABI,
      data: data as Hash,
    });
    return [to, functionName, args, value];
  });

const approveCall = [WETH, 'approve', [POOL, AMOUNT], 0n];
const stakeCall = (minReceive: bigint, value = AMOUNT) => [
  POOL,
  'stake',
  [AMOUNT, REFERRAL, minReceive],
  value,
];
const lastAction = () => dispatch.mock.calls.at(-1)?.[0];

beforeEach(() => {
  vi.clearAllMocks();
  sent.length = 0;
  allowance = 0n;
  perform = legacyPerformTransaction();
  sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
  refreshQuote.mockImplementation(async () => ({ amountOut: SHOWN }));
});

describe.each([
  ['an EOA', false],
  ['a smart account', true],
])('submitFastStake for %s', (_, isAA) => {
  it('stakes the submitted ETH with the quote as the floor, without an approval', async () => {
    await expect(submit(isAA)).resolves.toEqual({ isSuccess: true });

    expect(decoded(isAA)).toEqual([stakeCall(SHOWN)]);
  });

  it('approves exactly the submitted WETH when the allowance is short', async () => {
    allowance = AMOUNT - 1n;

    await expect(submit(isAA, TOKENS.weth)).resolves.toEqual({
      isSuccess: true,
    });

    expect(getAllowance).toHaveBeenCalledWith(ACCOUNT);
    expect(decoded(isAA)).toEqual([approveCall, stakeCall(SHOWN, 0n)]);
  });

  it('skips the approval when the allowance covers the amount', async () => {
    allowance = AMOUNT;

    await submit(isAA, TOKENS.weth);

    expect(decoded(isAA)).toEqual([stakeCall(SHOWN, 0n)]);
  });

  it('signs the fresh floor when the quote got better', async () => {
    refreshQuote.mockResolvedValue({ amountOut: SHOWN + 5n });

    await submit(isAA);

    expect(decoded(isAA)).toEqual([stakeCall(SHOWN + 5n)]);
  });

  it('sends nothing when the fresh quote is worse than the shown one', async () => {
    refreshQuote.mockResolvedValue({ amountOut: SHOWN - 1n });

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

describe('submitFastStake with WETH on an EOA', () => {
  it('re-reads the quote after the approval, right before the stake', async () => {
    await submit(false, TOKENS.weth);

    expectOrdered(approve, refreshQuote, stake);
  });

  it('does not stake when the quote got worse during the approval', async () => {
    refreshQuote.mockResolvedValue({ amountOut: SHOWN - 1n });

    await expect(submit(false, TOKENS.weth)).resolves.toEqual({
      isSuccess: false,
    });

    expect(decoded(false)).toEqual([approveCall]);
  });

  it('does not approve again on a retry after a landed approval', async () => {
    perform = legacyPerformTransaction('success', 'rejected');
    await submit(false, TOKENS.weth);
    allowance = AMOUNT;
    sent.length = 0;

    await expect(submit(false, TOKENS.weth)).resolves.toEqual({
      isSuccess: true,
    });

    expect(decoded(false)).toEqual([stakeCall(SHOWN, 0n)]);
  });
});
