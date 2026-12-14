import { zeroAddress, type Address, type PublicClient } from 'viem';

const { ACCOUNT, TELLER, VAULT, WETH } = vi.hoisted(() => ({
  ACCOUNT: '0x00000000000000000000000000000000000000aa' as const,
  TELLER: '0x4C74ccA483A278Bcb90Aea3f8F565e56202D82B2' as const,
  VAULT: '0xef417FCE1883c6653E7dC6AF7c6F85CCDE84Aa09' as const,
  WETH: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' as const,
}));

// bulkWithdraw(address,uint256,uint256,address), checked with `cast sig`
const BULK_WITHDRAW_SELECTOR = '0x3e64ce99';
const RATE = 1012681482084742508n;
const ONE = 10n ** 18n;

const state = vi.hoisted(() => ({
  isTellerPaused: vi.fn(),
  assetData: vi.fn(),
  accountantState: vi.fn(),
  getRate: vi.fn(),
  canCall: vi.fn(),
  readContract: vi.fn(),
  // the hook: the account and the two query results
  address: undefined as string | undefined,
  queries: [] as object[],
}));

vi.mock('modules/web3', async () => ({
  // the GGV consts build their refetch scope from these on load
  ACCOUNT_READ_QUERY_KEYS: (await import('modules/web3/consts/query-keys'))
    .ACCOUNT_READ_QUERY_KEYS,
  publicQueryKey: (await import('modules/web3/utils/public-query'))
    .publicQueryKey,
  publicQueryOptions: (query: unknown) => query,
  useDappStatus: () => ({ address: state.address }),
  useMainnetOnlyWagmi: () => ({}),
}));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  // the vault state first, then the permission
  useQuery: vi.fn(() => state.queries.shift()),
}));
vi.mock('config/networks/token-address', () => ({
  getTokenAddress: () => WETH,
}));
vi.mock('../../../contracts', async () => {
  const abi = await import('../../../contracts/abi/teller-abi');
  return {
    GGV_TELLER_ABI: abi.GGV_TELLER_ABI,
    getGGVTellerContract: () => ({
      address: TELLER,
      read: { isPaused: state.isTellerPaused, assetData: state.assetData },
    }),
    getGGVAccountantContract: () => ({
      read: {
        accountantState: state.accountantState,
        getRateInQuoteSafe: state.getRate,
      },
    }),
    getGGVVaultContract: () => ({
      address: VAULT,
      read: { decimals: async () => 18 },
    }),
    getGGVAuthorityContract: () => ({ read: { canCall: state.canCall } }),
  };
});

import { useQuery } from '@tanstack/react-query';

import { renderHook } from 'shared/test-utils/tx-test-utils';

import {
  fetchGGVBulkWithdrawalState,
  ggvBulkWithdrawPermissionQueryOptions,
  useGGVBulkWithdrawalState,
  withBulkWithdrawPermission,
} from '../use-ggv-bulk-withdrawal-state';

const publicClient = {
  chain: { id: 1 },
  readContract: state.readContract,
} as unknown as PublicClient;

// AccountantWithRateProviders.accountantState(): isPaused is field 8
const accountantState = (isPaused: boolean) =>
  [zeroAddress, 0n, 0n, 0n, 0n, 0, 0, 0n, isPaused, 0, 0, 0] as const;

const fetchState = () => fetchGGVBulkWithdrawalState(publicClient);

const readPermission = (address: Address | undefined) => {
  const { queryFn } = ggvBulkWithdrawPermissionQueryOptions(
    publicClient,
    address,
  );
  return (queryFn as () => Promise<boolean>)();
};

beforeEach(() => {
  vi.clearAllMocks();
  // Mainnet state on 17 Nov after Veda opens the method
  state.isTellerPaused.mockResolvedValue(false);
  state.assetData.mockResolvedValue([false, true, 0]);
  state.accountantState.mockResolvedValue(accountantState(false));
  state.getRate.mockResolvedValue(RATE);
  state.canCall.mockResolvedValue(true);
  state.readContract.mockResolvedValue(1000n * ONE);
});

describe('fetchGGVBulkWithdrawalState', () => {
  it('allows the withdraw when every check passes', async () => {
    const result = await fetchState();

    expect(result).toEqual({
      canWithdraw: true,
      reason: null,
      rate: RATE,
      shareDecimals: 18,
      minimumShares: 1n,
      // 1000 WETH / 1.0127 WETH per share
      withdrawCapacity: (1000n * ONE * ONE) / RATE,
    });
  });

  it('reads the rate and liquidity for WETH', async () => {
    await fetchState();

    expect(state.assetData).toHaveBeenCalledWith([WETH]);
    expect(state.getRate).toHaveBeenCalledWith([WETH]);
    expect(state.readContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: WETH,
        functionName: 'balanceOf',
        args: [VAULT],
      }),
    );
  });

  describe('permission gate', () => {
    it('asks the authority about bulkWithdraw on the Teller for the user', async () => {
      await readPermission(ACCOUNT);

      expect(state.canCall).toHaveBeenCalledWith([
        ACCOUNT,
        TELLER,
        BULK_WITHDRAW_SELECTOR,
      ]);
    });

    it('does not ask the authority without an account', async () => {
      expect(() => readPermission(undefined)).toThrow('needs an account');

      expect(state.canCall).not.toHaveBeenCalled();
    });

    it('does not read the permission with the vault state', async () => {
      await fetchState();

      expect(state.canCall).not.toHaveBeenCalled();
    });

    it('stops the withdraw until the method is open', async () => {
      const result = withBulkWithdrawPermission(await fetchState(), false);

      expect(result.canWithdraw).toBe(false);
      expect(result.reason).toBe('bulk-withdraw-unavailable');
    });

    it('keeps the vault state while the permission is unknown', async () => {
      const vaultState = await fetchState();

      expect(withBulkWithdrawPermission(vaultState, undefined)).toBe(
        vaultState,
      );
    });
  });

  describe('pause', () => {
    it('stops the withdraw when the Teller is paused', async () => {
      state.isTellerPaused.mockResolvedValue(true);

      const result = await fetchState();

      expect(result.canWithdraw).toBe(false);
      expect(result.reason).toBe('paused');
    });

    it('skips the rate read when the accountant is paused', async () => {
      state.accountantState.mockResolvedValue(accountantState(true));

      const result = await fetchState();

      // getRateInQuoteSafe reverts while paused
      expect(state.getRate).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        canWithdraw: false,
        reason: 'paused',
        rate: null,
        withdrawCapacity: null,
      });
    });

    it('reports pause before a closed method', async () => {
      state.isTellerPaused.mockResolvedValue(true);

      expect(withBulkWithdrawPermission(await fetchState(), false).reason).toBe(
        'paused',
      );
    });
  });

  describe('asset and liquidity', () => {
    it('stops the withdraw when WETH withdrawals are not allowed', async () => {
      state.assetData.mockResolvedValue([false, false, 0]);

      const result = await fetchState();

      expect(result.canWithdraw).toBe(false);
      expect(result.reason).toBe('withdrawal-stopped');
    });

    it('stops the withdraw when the vault has no WETH', async () => {
      state.readContract.mockResolvedValue(0n);

      const result = await fetchState();

      expect(result).toMatchObject({
        canWithdraw: false,
        reason: 'withdrawal-zero-capacity',
        withdrawCapacity: 0n,
      });
    });

    it('stops the withdraw when the vault WETH is less than one share', async () => {
      // 1 wei rounds down to 0 shares at RATE
      state.readContract.mockResolvedValue(1n);

      const result = await fetchState();

      expect(result).toMatchObject({
        canWithdraw: false,
        reason: 'withdrawal-zero-capacity',
        withdrawCapacity: 0n,
      });
    });

    it('reports a closed method before zero liquidity', async () => {
      state.readContract.mockResolvedValue(0n);

      expect(withBulkWithdrawPermission(await fetchState(), false).reason).toBe(
        'bulk-withdraw-unavailable',
      );
    });
  });

  it('fails when a read fails, so the form does not show stale data', async () => {
    state.assetData.mockRejectedValue(new Error('RPC error'));

    await expect(fetchState()).rejects.toThrow('RPC error');
  });
});

type QueryResult = { data?: unknown; isLoading?: boolean; isError?: boolean };

describe('useGGVBulkWithdrawalState', () => {
  type RenderArgs = {
    address?: string;
    stateQuery?: QueryResult;
    permissionQuery?: QueryResult;
  };

  const render = async ({
    address,
    stateQuery,
    permissionQuery = {},
  }: RenderArgs) => {
    state.address = address;
    // a settled read unless the test says otherwise
    const settled = { isLoading: false, isError: false };
    state.queries = [
      { ...settled, ...(stateQuery ?? { data: await fetchState() }) },
      { ...settled, ...permissionQuery },
    ];
    return renderHook(() => useGGVBulkWithdrawalState());
  };

  describe('data', () => {
    it('gives the vault state without a wallet', async () => {
      const result = await render({});

      expect(result.data).toEqual(await fetchState());
    });

    it('applies the permission of the connected account', async () => {
      const result = await render({
        address: ACCOUNT,
        permissionQuery: { data: false },
      });

      expect(result.data).toMatchObject({
        canWithdraw: false,
        reason: 'bulk-withdraw-unavailable',
      });
    });

    it('gives the vault state when the account can call the method', async () => {
      const result = await render({
        address: ACCOUNT,
        permissionQuery: { data: true },
      });

      expect(result.data).toEqual(await fetchState());
    });

    it('gives no state until the account check is read', async () => {
      const result = await render({ address: ACCOUNT });

      expect(result.data).toBeUndefined();
    });

    it('gives no state until the vault state is read', async () => {
      const result = await render({
        address: ACCOUNT,
        stateQuery: { isLoading: true },
        permissionQuery: { data: true },
      });

      expect(result.data).toBeUndefined();
    });
  });

  describe('permission read', () => {
    const permissionOptions = () => vi.mocked(useQuery).mock.calls[1]?.[0];

    it('does not read the permission without a wallet', async () => {
      await render({});

      expect(permissionOptions()).toMatchObject({ enabled: false });
    });

    it('does not show the previous account permission to the next account', async () => {
      await render({ address: ACCOUNT, permissionQuery: { data: true } });

      expect(permissionOptions()).toMatchObject({ enabled: true });
      expect(permissionOptions()).not.toHaveProperty('placeholderData');
    });
  });

  describe('isLoading', () => {
    it('loads while the vault state loads', async () => {
      const result = await render({
        stateQuery: { isLoading: true },
      });

      expect(result.isLoading).toBe(true);
    });

    it('loads while the account check loads', async () => {
      const result = await render({
        address: ACCOUNT,
        permissionQuery: { isLoading: true },
      });

      expect(result.isLoading).toBe(true);
    });

    it('does not load when both reads are done', async () => {
      const result = await render({
        address: ACCOUNT,
        permissionQuery: { data: true },
      });

      expect(result.isLoading).toBe(false);
    });
  });

  describe('isError', () => {
    it('fails when the vault state read fails', async () => {
      const result = await render({ stateQuery: { isError: true } });

      expect(result.isError).toBe(true);
    });

    it('fails without a state when the account check fails', async () => {
      // the withdrawal state then shows 'state-unavailable'
      const result = await render({
        address: ACCOUNT,
        permissionQuery: { isError: true },
      });

      expect(result).toMatchObject({ isError: true, data: undefined });
    });

    it('does not fail when both reads succeed', async () => {
      const result = await render({
        address: ACCOUNT,
        permissionQuery: { data: true },
      });

      expect(result.isError).toBe(false);
    });
  });
});
