import {
  decodeFunctionData,
  encodeFunctionData,
  getAddress,
  parseAbi,
  type Hash,
} from 'viem';

import { getTokenAddress } from 'config/networks/token-address';
import { TOKENS } from 'consts/tokens';
import { runTxFlow } from 'modules/web3/tx-flow/run-tx-flow';
import {
  aaSendCalls,
  expectOrdered,
  legacyPerformTransaction,
  sentAACalls,
} from 'shared/test-utils/tx-test-utils';

import { submitL1WrapEth } from './submit';

import type {
  AACall,
  TxFlowArgs,
  TxFlowDeps,
} from 'modules/web3/tx-flow/types';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { WrapRouteSubmitTools } from '../../../types';

const ACCOUNT = getAddress('0x00000000000000000000000000000000000000aa');
const REFERRAL = getAddress('0x00000000000000000000000000000000000000bb');
const STAKER = getAddress('0x00000000000000000000000000000000000000f1');
const WETH = getTokenAddress(1, TOKENS.weth) as Hash;
const HASH: Hash = `0x${'1'.repeat(64)}`;
const AMOUNT = 1_234_567_890_123_456_789n;
const SHOWN = 1_000_000_000_000_000_000n;
const ABI = parseAbi([
  'function stakeETH(address referral) payable returns (uint256)',
  'function withdraw(uint256 wad)',
]);

type WrapArgs = { value: bigint; referralAddress: Hash };

const sent: AACall[] = [];
let perform = legacyPerformTransaction();
let sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
const dispatch = vi.fn();
const retry = vi.fn();
const refreshQuote = vi.fn(async () => ({ amountOut: SHOWN, stethAmount: 0n }));

const wrapTx = ({ referralAddress }: WrapArgs) => ({
  to: STAKER,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'stakeETH',
    args: [referralAddress],
  }),
});

const wrapEth = vi.fn((args: WrapArgs & { callback: TransactionCallback }) =>
  perform({
    account: { address: ACCOUNT },
    callback: args.callback,
    getGasLimit: async () => 100_000n,
    sendTransaction: async () => {
      sent.push({ ...wrapTx(args), value: args.value });
      return HASH;
    },
  }),
);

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
    lidoSDK: {
      core: {
        chainId: 1,
        publicClient: { estimateContractGas: async () => 50_000n },
        useWalletClient: () => ({
          writeContract: async ({
            address,
            functionName,
            args,
          }: {
            address: Hash;
            functionName: 'withdraw';
            args: [bigint];
          }) => {
            sent.push({
              to: address,
              data: encodeFunctionData({ abi: ABI, functionName, args }),
            });
            return HASH;
          },
        }),
        performTransaction: (props: Parameters<typeof perform>[0]) =>
          perform(props),
      },
      wrap: {
        wrapEthPopulateTx: async (args: WrapArgs) => wrapTx(args),
        wrapEth,
      },
    },
    lidoSDKL2: {},
  }) as unknown as WrapRouteSubmitTools;

const submit = (isAA: boolean, token: string = TOKENS.eth) =>
  submitL1WrapEth(
    {
      amount: AMOUNT,
      tokenIn: { chainId: 1, token },
      referral: REFERRAL,
    },
    { quote: { amountOut: SHOWN, stethAmount: 0n }, refreshQuote, retry },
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

const stakeCall = [STAKER, 'stakeETH', [REFERRAL], AMOUNT];
const unwrapCall = [WETH, 'withdraw', [AMOUNT], 0n];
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
])('submitL1WrapEth for %s', (_, isAA) => {
  it('wraps the submitted ETH with the referral after a quote re-read', async () => {
    await expect(submit(isAA)).resolves.toEqual({ isSuccess: true });

    expect(decoded(isAA)).toEqual([stakeCall]);
    expectOrdered(refreshQuote, isAA ? sendCalls : wrapEth);
  });

  it('unwraps exactly the submitted WETH, then wraps it', async () => {
    await expect(submit(isAA, TOKENS.weth)).resolves.toEqual({
      isSuccess: true,
    });

    expect(decoded(isAA)).toEqual([unwrapCall, stakeCall]);
  });

  it('sends nothing when the fresh quote is worse than the shown one', async () => {
    refreshQuote.mockResolvedValue({ amountOut: SHOWN - 1n, stethAmount: 0n });

    await expect(submit(isAA, TOKENS.weth)).resolves.toEqual({
      isSuccess: false,
      nextValues: undefined,
    });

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

    await expect(submit(isAA)).resolves.toEqual({
      isSuccess: false,
      nextValues: undefined,
    });

    expect(sent).toEqual([]);
    expect(lastAction().bottomCTA.props.onClick).toBe(retry);
  });
});

describe('submitL1WrapEth after a landed WETH unwrap', () => {
  it('switches the form to ETH when the wrap is rejected', async () => {
    perform = legacyPerformTransaction('success', 'rejected');

    await expect(submit(false, TOKENS.weth)).resolves.toEqual({
      isSuccess: false,
      nextValues: { tokenIn: { chainId: 1, token: TOKENS.eth } },
    });
  });
});
