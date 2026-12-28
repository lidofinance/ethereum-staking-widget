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
  legacyPerformTransaction,
  sentAACalls,
  type LegacyOutcome,
} from 'shared/test-utils/tx-test-utils';

import { submitStake } from './submit';

import type {
  AACall,
  TxFlowArgs,
  TxFlowDeps,
} from 'modules/web3/tx-flow/types';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { StakeRouteSubmitTools } from '../../types';

const ACCOUNT = getAddress('0x00000000000000000000000000000000000000aa');
const REFERRAL = getAddress('0x00000000000000000000000000000000000000bb');
const STETH = getTokenAddress(1, TOKENS.steth) as Hash;
const WETH = getTokenAddress(1, TOKENS.weth) as Hash;
const HASH: Hash = `0x${'1'.repeat(64)}`;
const AMOUNT = 1_234_567_890_123_456_789n;
const ABI = parseAbi([
  'function submit(address referral) payable returns (uint256)',
  'function withdraw(uint256 wad)',
]);

const sent: AACall[] = [];
let perform = legacyPerformTransaction();
let sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
const dispatch = vi.fn();
const retry = vi.fn();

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
      stake: {
        stakeEth: ({
          value,
          referralAddress,
          callback,
        }: {
          value: bigint;
          referralAddress: Hash;
          callback: TransactionCallback;
        }) =>
          send(
            {
              to: STETH,
              data: encodeFunctionData({
                abi: ABI,
                functionName: 'submit',
                args: [referralAddress],
              }),
              value,
            },
            callback,
          ),
      },
    },
    lidoSDKL2: {},
  }) as unknown as StakeRouteSubmitTools;

const submit = (isAA: boolean, token: string = TOKENS.eth) =>
  submitStake(
    {
      amount: AMOUNT,
      tokenIn: { chainId: 1, token },
      tokenOut: { chainId: 1, token: TOKENS.steth },
      referral: REFERRAL,
    },
    {
      quote: { amountOut: AMOUNT },
      refreshQuote: async () => ({ amountOut: AMOUNT }),
      retry,
    },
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

const stakeCall = [STETH, 'submit', [REFERRAL], AMOUNT];
const unwrapCall = [WETH, 'withdraw', [AMOUNT], 0n];
const lastAction = () => dispatch.mock.calls.at(-1)?.[0];

beforeEach(() => {
  vi.clearAllMocks();
  sent.length = 0;
  perform = legacyPerformTransaction();
  sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
});

describe.each([
  ['an EOA', false],
  ['a smart account', true],
])('submitStake for %s', (_, isAA) => {
  it('stakes the submitted ETH with the referral', async () => {
    await expect(submit(isAA)).resolves.toEqual({ isSuccess: true });

    expect(decoded(isAA)).toEqual([stakeCall]);
  });

  it('unwraps exactly the submitted WETH, then stakes it', async () => {
    await expect(submit(isAA, TOKENS.weth)).resolves.toEqual({
      isSuccess: true,
    });

    expect(decoded(isAA)).toEqual([unwrapCall, stakeCall]);
  });

  it('reports a rejection, keeps WETH selected and offers a retry', async () => {
    perform = legacyPerformTransaction('rejected');
    sendCalls = aaSendCalls({
      callId: '0xcall',
      txHash: HASH,
      failWith: new Error('User rejected the request'),
    });

    await expect(submit(isAA, TOKENS.weth)).resolves.toEqual({
      isSuccess: false,
      nextValues: undefined,
    });

    expect(sent).toEqual([]);
    expect(lastAction().type).toBe('error');
    expect(lastAction().bottomCTA.props.onClick).toBe(retry);
  });
});

describe('submitStake after a landed WETH unwrap', () => {
  it.each<LegacyOutcome>(['rejected', 'reverted', 'unestimated'])(
    'switches the form to ETH when the stake ends as %s',
    async (outcome) => {
      perform = legacyPerformTransaction('success', outcome);

      await expect(submit(false, TOKENS.weth)).resolves.toEqual({
        isSuccess: false,
        nextValues: { tokenIn: { chainId: 1, token: TOKENS.eth } },
      });

      expect(lastAction().type).toBe('error');
    },
  );
});
