import {
  decodeFunctionData,
  encodeFunctionData,
  getAddress,
  parseAbi,
  type Hash,
} from 'viem';
import { QueryClient } from '@tanstack/react-query';

import { runTxFlow } from 'modules/web3/tx-flow/run-tx-flow';
import { stakingKeys } from 'features/staking/query-keys';
import {
  aaSendCalls,
  legacyPerformTransaction,
  renderHook,
  sentAACalls,
} from 'shared/test-utils/tx-test-utils';

import { useClaimRequests } from './use-claim-requests';

import type {
  AACall,
  TxFlowArgs,
  TxFlowDeps,
} from 'modules/web3/tx-flow/types';
import type { TransactionCallback } from '@lidofinance/lido-ethereum-sdk/core';
import type { RequestStatusClaimable, WithdrawalRequests } from '../requests';

const state = vi.hoisted(
  (): { tools?: object; queryClient?: object; walletChainId: number } => ({
    walletChainId: 1,
  }),
);

vi.mock('wagmi/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('wagmi/actions')>()),
  getConnection: () => ({ chainId: state.walletChainId }),
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => state.queryClient,
}));
vi.mock('../../utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils')>()),
  useTxSubmitTools: () => state.tools,
}));
vi.mock('../requests', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../requests')>()),
  useRequestsChainId: () => 1,
}));
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));

const ACCOUNT = getAddress('0x00000000000000000000000000000000000000aa');
const QUEUE = getAddress('0x00000000000000000000000000000000000000ad');
const HASH: Hash = `0x${'1'.repeat(64)}`;
const ABI = parseAbi([
  'function claimWithdrawals(uint256[] requestIds, uint256[] hints)',
]);

const request = (id: bigint, hint: bigint, eth: bigint) =>
  ({
    id,
    stringId: id.toString(),
    hint,
    claimableEth: eth,
    amountOfStETH: eth,
  }) as RequestStatusClaimable;

const FIRST = request(7n, 3n, 10n);
const SECOND = request(9n, 4n, 20n);
const OTHER = request(11n, 5n, 40n);
const REQUESTS_KEY = stakingKeys.withdrawal.requests({
  chainId: 1,
  account: ACCOUNT,
});

type ClaimArgs = { requestsIds: bigint[]; hints: bigint[] };

const sent: AACall[] = [];
let perform = legacyPerformTransaction();
let sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
let queryClient = new QueryClient();
const dispatch = vi.fn();
const retry = vi.fn();

const claimTx = ({ requestsIds, hints }: ClaimArgs) => ({
  to: QUEUE,
  data: encodeFunctionData({
    abi: ABI,
    functionName: 'claimWithdrawals',
    args: [requestsIds, hints],
  }),
});

const createTools = (isAA: boolean) => ({
  account: ACCOUNT,
  wagmiConfig: {},
  dispatchTransactionModal: dispatch,
  startTransactionRun: () => () => undefined,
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
      claim: {
        claimRequestsPopulateTx: async (args: ClaimArgs) => claimTx(args),
        claimRequests: (args: ClaimArgs & { callback: TransactionCallback }) =>
          perform({
            account: { address: ACCOUNT },
            callback: args.callback,
            getGasLimit: async () => 100_000n,
            sendTransaction: async () => {
              sent.push(claimTx(args));
              return HASH;
            },
          }),
      },
    },
  },
});

const claim = (isAA: boolean) => {
  state.tools = createTools(isAA);
  return renderHook(() => useClaimRequests({ retry }))([FIRST, SECOND]);
};

const decoded = (isAA: boolean) =>
  (isAA ? sentAACalls(sendCalls) : sent).map(({ to, data }) => {
    const { functionName, args } = decodeFunctionData({
      abi: ABI,
      data: data as Hash,
    });
    return [to, functionName, args];
  });

const claimableIds = () =>
  queryClient
    .getQueryData<WithdrawalRequests>(REQUESTS_KEY)
    ?.sortedClaimableRequests.map(({ id }) => id);
const lastAction = () => dispatch.mock.calls.at(-1)?.[0];

beforeEach(() => {
  vi.clearAllMocks();
  sent.length = 0;
  perform = legacyPerformTransaction();
  sendCalls = aaSendCalls({ callId: '0xcall', txHash: HASH });
  queryClient = new QueryClient();
  queryClient.setQueryData(REQUESTS_KEY, {
    sortedClaimableRequests: [FIRST, SECOND, OTHER],
    readyCount: 3,
    claimedCount: 3,
    claimableAmountOfETH: 70n,
    claimableAmountOfStETH: 70n,
  });
  state.queryClient = queryClient;
  state.walletChainId = 1;
});

describe.each([
  ['an EOA', false],
  ['a smart account', true],
])('useClaimRequests for %s', (_, isAA) => {
  it('claims the chosen requests, each with its hint', async () => {
    await expect(claim(isAA)).resolves.toMatchObject({ isSuccess: true });

    expect(decoded(isAA)).toEqual([
      [
        QUEUE,
        'claimWithdrawals',
        [
          [7n, 9n],
          [3n, 4n],
        ],
      ],
    ]);
  });

  it('drops the claimed requests from the list', async () => {
    await claim(isAA);

    expect(claimableIds()).toEqual([11n]);
  });

  it('keeps the requests and offers a retry after a rejection', async () => {
    perform = legacyPerformTransaction('rejected');
    sendCalls = aaSendCalls({
      callId: '0xcall',
      txHash: HASH,
      failWith: new Error('User rejected the request'),
    });

    await expect(claim(isAA)).resolves.toMatchObject({ isSuccess: false });

    expect(sent).toEqual([]);
    expect(claimableIds()).toEqual([7n, 9n, 11n]);
    expect(lastAction().bottomCTA.props.onClick).toBe(retry);
  });
});

describe('useClaimRequests outside the requests chain', () => {
  it('sends nothing', async () => {
    state.walletChainId = 10;
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    await expect(claim(false)).resolves.toEqual({ isSuccess: false });

    expect(sent).toEqual([]);
    error.mockRestore();
  });
});
