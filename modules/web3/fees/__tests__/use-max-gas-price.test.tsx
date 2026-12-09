import { CHAINS } from 'config/chains';
import { renderHook } from 'shared/test-utils/tx-test-utils';

type QueryArgs = {
  queryKey: [string, Record<string, unknown>];
  enabled?: boolean;
  queryFn: () => Promise<unknown>;
};

type State = {
  dappChainId: number;
  isAA: boolean;
  publicClient: object | undefined;
  data: unknown;
  // the useQuery call of the last render
  call: QueryArgs | undefined;
};

const state = vi.hoisted((): State => ({
  dappChainId: 1,
  isAA: false,
  publicClient: {},
  data: undefined,
  call: undefined,
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: (args: QueryArgs) => {
    state.call = args;
    return { data: state.data, isLoading: false, error: null };
  },
}));
vi.mock('wagmi', () => ({ usePublicClient: () => state.publicClient }));
vi.mock('modules/web3/hooks/use-dapp-status', () => ({
  useDappStatus: () => ({ chainId: state.dappChainId }),
}));
vi.mock('modules/web3/hooks/use-aa', () => ({
  useAA: () => ({ isAA: state.isAA }),
}));
vi.mock('../estimate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../estimate')>()),
  estimateMaxFee: vi.fn(),
}));

import { estimateMaxFee } from '../estimate';
import { useMaxGasPrice } from '../hooks/use-max-gas-price';

const PRICE = 30n * 10n ** 9n;

const maxGasPrice = (chainId?: number) => {
  const result = renderHook(() => useMaxGasPrice(chainId));
  if (!state.call) throw new Error('the price query was not set up');
  return { result, call: state.call };
};

beforeEach(() => {
  state.dappChainId = CHAINS.Mainnet;
  state.isAA = false;
  state.publicClient = {};
  state.data = undefined;
  state.call = undefined;
  vi.mocked(estimateMaxFee).mockReset();
});

describe('useMaxGasPrice', () => {
  it('exposes the chain-wide max fee', () => {
    state.data = {
      lastBaseFeePerGas: 0n,
      maxPriorityFeePerGas: 0n,
      maxFeePerGas: PRICE,
    };
    expect(maxGasPrice(CHAINS.Base).result.maxGasPrice).toBe(PRICE);
  });

  it('keys the price on the chain and on who prices the tx', () => {
    state.isAA = true;
    expect(maxGasPrice(CHAINS.Base).call.queryKey).toEqual([
      'max-gas-price',
      { chainId: CHAINS.Base, isWalletPriced: true },
    ]);
  });

  it('defaults to the dapp chain', () => {
    state.dappChainId = CHAINS.Base;
    expect(maxGasPrice().call.queryKey[1]).toMatchObject({
      chainId: CHAINS.Base,
    });
  });

  it('does not query without a public client', () => {
    state.publicClient = undefined;
    expect(maxGasPrice(CHAINS.Base).call.enabled).toBe(false);
  });

  it('asks the fee model for the max fee of the pricing side', async () => {
    const fee = {
      lastBaseFeePerGas: 1n,
      maxPriorityFeePerGas: 2n,
      maxFeePerGas: 3n,
    };
    vi.mocked(estimateMaxFee).mockResolvedValue(fee);
    state.isAA = true;

    await expect(maxGasPrice(CHAINS.Base).call.queryFn()).resolves.toBe(fee);
    expect(estimateMaxFee).toHaveBeenCalledWith(
      state.publicClient,
      CHAINS.Base,
      { isWalletPriced: true },
    );
  });
});
