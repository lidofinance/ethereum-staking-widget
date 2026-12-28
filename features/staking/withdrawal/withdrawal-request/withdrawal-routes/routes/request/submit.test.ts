import {
  decodeFunctionData,
  encodeFunctionData,
  getAddress,
  parseAbi,
  type Hash,
} from 'viem';
import { TransactionCallbackStage } from '@lidofinance/lido-ethereum-sdk/core';

import { TOKENS } from 'consts/tokens';
import { runTxFlow } from 'modules/web3/tx-flow/run-tx-flow';
import {
  aaSendCalls,
  legacyPerformTransaction,
  sentAACalls,
} from 'shared/test-utils/tx-test-utils';

import { submitRequest } from './submit';

import type {
  AACall,
  TxFlowArgs,
  TxFlowDeps,
} from 'modules/web3/tx-flow/types';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { WithdrawalRouteSubmitTools } from '../../types';
import type { RequestContext } from './types';

const ACCOUNT = getAddress('0x00000000000000000000000000000000000000aa');
const STETH = getAddress('0x00000000000000000000000000000000000000ab');
const WSTETH = getAddress('0x00000000000000000000000000000000000000ac');
const QUEUE = getAddress('0x00000000000000000000000000000000000000ad');
const HASH: Hash = `0x${'1'.repeat(64)}`;
const MAX = 1_000n * 10n ** 18n;
const AMOUNT = 2n * MAX + 5n * 10n ** 18n;
const REQUESTS = [MAX, MAX, 5n * 10n ** 18n];
const ABI = parseAbi([
  'function approve(address spender, uint256 amount) returns (bool)',
  'function requestWithdrawals(uint256[] amounts, address owner)',
  'function requestWithdrawalsWstETH(uint256[] amounts, address owner)',
  'function requestWithdrawalsWithPermit(uint256[] amounts, address owner, uint256 deadline)',
]);

type Token = 'stETH' | 'wstETH';
type ApproveArgs = { amount: bigint; token: Token };
type RequestArgs = { requests: bigint[]; token: Token; receiver?: Hash };
type Callback = { callback: TransactionCallback };

const sent: AACall[] = [];
let allowance = 0n;
let isForceAllowance = false;
let perform = legacyPerformTransaction();
let sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
const dispatch = vi.fn();
const confirm = vi.fn(async (): Promise<true | null> => true);
const retry = vi.fn();
const switchToAllowanceFlow = vi.fn();
const signPermit = vi.fn(async () => undefined);

const approveTx = ({ amount, token }: ApproveArgs) => ({
  to: token === 'stETH' ? STETH : WSTETH,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'approve',
    args: [QUEUE, amount],
  }),
});
// the SDK sends to the connected account unless given a receiver
const requestTx = ({ requests, token, receiver = ACCOUNT }: RequestArgs) => ({
  to: QUEUE,
  data: encodeFunctionData({
    abi: ABI,
    functionName:
      token === 'stETH' ? 'requestWithdrawals' : 'requestWithdrawalsWstETH',
    args: [requests, receiver],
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

const getAllowance = vi.fn(async (_args: object) => allowance);

const createTools = (isAA: boolean) =>
  ({
    account: ACCOUNT,
    dispatchTransactionModal: dispatch,
    dispatchAsyncModal: confirm,
    getIsForceAllowance: () => isForceAllowance,
    switchToAllowanceFlow,
    txFlow: (args: TxFlowArgs) =>
      runTxFlow(args, {
        isAA,
        address: ACCOUNT,
        validateAddress: async () => true,
        sendAACalls: sendCalls as TxFlowDeps['sendAACalls'],
        isCurrent: () => true,
      }),
    lidoSDK: {
      withdraw: {
        approval: {
          getAllowance,
          approvePopulateTx: async (args: ApproveArgs) => approveTx(args),
          approve: (args: ApproveArgs & Callback) =>
            send(approveTx(args), args.callback),
        },
        request: {
          requestWithdrawalPopulateTx: async (args: RequestArgs) =>
            requestTx(args),
          requestWithdrawal: (args: RequestArgs & Callback) =>
            send(requestTx(args), args.callback),
          requestWithdrawalWithPermit: async ({
            requests,
            deadline,
            callback,
          }: RequestArgs & Callback & { deadline: bigint }) => {
            await callback({ stage: TransactionCallbackStage.PERMIT });
            await signPermit();
            return send(
              {
                to: QUEUE,
                data: encodeFunctionData({
                  abi: ABI,
                  functionName: 'requestWithdrawalsWithPermit',
                  args: [requests, ACCOUNT, deadline],
                }),
              },
              callback,
            );
          },
        },
      },
    },
  }) as unknown as WithdrawalRouteSubmitTools;

type SubmitOptions = {
  token?: string;
  context?: Partial<RequestContext>;
};

const submit = (
  isAA: boolean,
  { token = TOKENS.steth, context }: SubmitOptions = {},
) =>
  submitRequest(
    { amount: AMOUNT, tokenIn: { chainId: 1, token } },
    {
      quote: { amountOut: AMOUNT },
      refreshQuote: async () => ({ amountOut: AMOUNT }),
      retry,
      context: {
        minPerRequest: 100n,
        maxPerRequest: MAX,
        maxRequestCount: 10,
        canSignPermit: true,
        isAA,
        isBunker: false,
        ...context,
      } as RequestContext,
    },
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

const approveCall = (token = STETH) => [token, 'approve', [QUEUE, AMOUNT]];
const requestCall = [QUEUE, 'requestWithdrawals', [REQUESTS, ACCOUNT]];
const lastAction = () => dispatch.mock.calls.at(-1)?.[0];

beforeEach(() => {
  vi.clearAllMocks();
  sent.length = 0;
  allowance = 0n;
  isForceAllowance = false;
  perform = legacyPerformTransaction();
  sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
  confirm.mockResolvedValue(true);
  signPermit.mockResolvedValue(undefined);
});

describe.each([
  ['an EOA', false],
  ['a smart account', true],
])('submitRequest for %s', (_, isAA) => {
  it('requests the submitted amount, split, to the account without an approval', async () => {
    allowance = AMOUNT;

    await expect(submit(isAA)).resolves.toEqual({ isSuccess: true });

    expect(getAllowance).toHaveBeenCalledWith({
      account: ACCOUNT,
      token: 'stETH',
    });
    expect(decoded(isAA)).toEqual([requestCall]);
    expect(signPermit).not.toHaveBeenCalled();
  });

  it('requests wstETH through the wstETH queue method', async () => {
    allowance = AMOUNT;

    await submit(isAA, { token: TOKENS.wsteth });

    expect(decoded(isAA)).toEqual([
      [QUEUE, 'requestWithdrawalsWstETH', [REQUESTS, ACCOUNT]],
    ]);
  });

  it('reports a rejection and offers a retry', async () => {
    allowance = AMOUNT;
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

describe('submitRequest short of allowance', () => {
  it('batches an approval of exactly the amount for a smart account', async () => {
    allowance = AMOUNT - 1n;

    await expect(submit(true)).resolves.toEqual({ isSuccess: true });

    expect(decoded(true)).toEqual([approveCall(), requestCall]);
    expect(signPermit).not.toHaveBeenCalled();
  });

  it('signs a permit valid for a day instead of approving for an EOA', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const now = BigInt(Date.now() / 1000);

    await expect(submit(false)).resolves.toEqual({ isSuccess: true });
    vi.useRealTimers();

    const [[, functionName, args], ...rest] = decoded(false);
    expect(rest).toEqual([]);
    expect(functionName).toBe('requestWithdrawalsWithPermit');
    const [requests, owner, deadline] = args as [bigint[], Hash, bigint];
    expect(requests).toEqual(REQUESTS);
    expect(owner).toBe(ACCOUNT);
    expect(deadline).toBeGreaterThanOrEqual(now + 86_400n);
    expect(deadline).toBeLessThan(now + 86_400n + 1_000n);
  });

  it.each([
    ['cannot sign permits', { canSignPermit: false }, false],
    ['chose the allowance flow', {}, true],
  ])(
    'approves and then requests when the EOA %s',
    async (_, context, isForced) => {
      isForceAllowance = isForced;

      await expect(
        submit(false, { token: TOKENS.wsteth, context }),
      ).resolves.toEqual({ isSuccess: true });

      expect(decoded(false)).toEqual([
        approveCall(WSTETH),
        [QUEUE, 'requestWithdrawalsWstETH', [REQUESTS, ACCOUNT]],
      ]);
      expect(signPermit).not.toHaveBeenCalled();
    },
  );

  it('offers to approve with a transaction when the permit is not signed', async () => {
    signPermit.mockRejectedValue(new Error('User rejected the request'));

    await expect(submit(false)).resolves.toEqual({ isSuccess: false });

    expect(sent).toEqual([]);
    expect(lastAction().bottomCTA.props.onClick).toBe(retry);
    const [, link] = lastAction().extra.props.children.filter(
      (child: unknown) => child !== ' ',
    );
    link.props.onClick();
    expect(switchToAllowanceFlow).toHaveBeenCalledTimes(1);
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

describe('submitRequest in bunker mode', () => {
  it('sends the request once confirmed', async () => {
    allowance = AMOUNT;

    await expect(
      submit(false, { context: { isBunker: true } }),
    ).resolves.toEqual({ isSuccess: true });

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(decoded(false)).toEqual([requestCall]);
  });

  it('sends nothing when the user declines', async () => {
    confirm.mockResolvedValue(null);

    await expect(
      submit(false, { context: { isBunker: true } }),
    ).resolves.toEqual({ isSuccess: false });

    expect(getAllowance).not.toHaveBeenCalled();
    expect(sent).toEqual([]);
  });
});
