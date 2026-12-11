import { renderToStaticMarkup } from 'react-dom/server';

import { useFormStatus } from 'shared/hook-form';
import { useFormControllerContext } from 'shared/hook-form/form-controller';

const AMOUNT = 10n ** 18n;

type StateQuery = { isLoading: boolean; isError: boolean; data?: object };

const BULK_STATE = {
  canWithdraw: true,
  reason: null,
  rate: 2n * AMOUNT,
  shareDecimals: 18,
  minimumShares: 1n,
  withdrawCapacity: 100n * AMOUNT,
};

type MockState = {
  bulkWithdraw: ReturnType<typeof vi.fn>;
  stateQuery: StateQuery;
};

const state = vi.hoisted((): MockState => ({
  bulkWithdraw: vi.fn(async () => false),
  stateQuery: { isLoading: false, isError: false },
}));

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ query: vi.fn() }),
}));
vi.mock('modules/web3', async (importOriginal) => ({
  ...(await importOriginal<typeof import('modules/web3')>()),
  useDappStatus: () => ({
    address: '0x00000000000000000000000000000000000000aa',
    isDappActive: true,
    isWalletConnected: true,
  }),
  useMainnetOnlyWagmi: () => ({ publicClientMainnet: {} }),
}));
// Mocks for the preview hook
vi.mock('shared/hooks', () => ({ useDebouncedValue: <T,>(value: T) => value }));
vi.mock('shared/hooks/use-eth-usd', () => ({
  useEthUsd: () => ({ isLoading: false }),
}));
vi.mock('../../../hooks/use-ggv-available', () => ({
  useGGVAvailable: () => ({ isGGVAvailable: true, isWithdrawEnabled: true }),
}));
vi.mock('../../../hooks/use-ggv-position', () => ({
  ggvPositionQueryOptions: vi.fn(),
  useGGVPosition: () => ({ sharesBalance: AMOUNT }),
}));
vi.mock('../../hooks/use-ggv-shares-state', () => ({
  useGGVUserShareState: () => ({ isLoading: false, data: undefined }),
}));
vi.mock('../../hooks/use-is-unlocked', () => ({ useIsUnlocked: () => false }));
vi.mock('../../hooks/use-ggv-bulk-withdrawal-state', () => ({
  ggvBulkWithdrawalStateQueryOptions: vi.fn(),
  useGGVBulkWithdrawalState: () => state.stateQuery,
}));
vi.mock('../../hooks/use-ggv-bulk-withdraw', () => ({
  useGGVBulkWithdraw: () => ({ withdrawGGV: state.bulkWithdraw }),
}));

import { GGVWithdrawFormProvider } from '..';
import { useGGVPreviewWithdrawal } from '../../hooks/use-ggv-preview-withdrawal';

// Renders the real provider with the status, the preview and the submit callback
const render = () => {
  const result = {} as {
    status: ReturnType<typeof useFormStatus>;
    preview: ReturnType<typeof useGGVPreviewWithdrawal>;
    onSubmit: (values: { amount: bigint }) => Promise<boolean>;
  };
  const Probe = () => {
    result.status = useFormStatus();
    result.preview = useGGVPreviewWithdrawal(AMOUNT);
    result.onSubmit = useFormControllerContext().onSubmit;
    return null;
  };
  renderToStaticMarkup(
    <GGVWithdrawFormProvider>
      <Probe />
    </GGVWithdrawFormProvider>,
  );
  return result;
};

beforeEach(() => {
  vi.clearAllMocks();
  state.stateQuery = { isLoading: false, isError: false };
});

describe('GGVWithdrawFormProvider submit', () => {
  it('sends the instant WETH withdraw', async () => {
    state.bulkWithdraw.mockResolvedValue(true);

    const result = await render().onSubmit({ amount: AMOUNT });

    expect(state.bulkWithdraw).toHaveBeenCalledWith({ amount: AMOUNT });
    expect(result).toBe(true);
  });
});

describe('GGVWithdrawFormProvider state read failure', () => {
  it('blocks the submit and stops the preview after an initial read failure', () => {
    state.stateQuery = { isLoading: false, isError: true };

    const { status, preview } = render();

    expect(status.disabledReason).toBe(
      'Could not load the withdrawal data. Please try again later.',
    );
    // No endless spinner: there is no rate to wait for
    expect(preview.isLoading).toBe(false);
    expect(preview.data.assets).toBeUndefined();
  });

  it.each([
    ['a retry succeeds', { isLoading: false, isError: false }],
    ['a refetch fails with cached data', { isLoading: false, isError: true }],
  ])('keeps the form working when %s', (_, query) => {
    state.stateQuery = { ...query, data: BULK_STATE };

    const { status, preview } = render();

    expect(status.disabledReason).toBeUndefined();
    // 1 GG at 2 WETH per share
    expect(preview).toMatchObject({
      isLoading: false,
      data: { assets: 2n * AMOUNT },
    });
  });

  it('blocks the submit with the contract reason', () => {
    state.stateQuery = {
      isLoading: false,
      isError: false,
      data: { ...BULK_STATE, canWithdraw: false, reason: 'paused' },
    };

    expect(render().status.disabledReason).toBe(
      'Withdrawals are currently paused. Please try again later.',
    );
  });
});
