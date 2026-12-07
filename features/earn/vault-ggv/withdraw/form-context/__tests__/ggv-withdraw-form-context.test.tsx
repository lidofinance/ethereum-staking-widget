import { useContext } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useFormState } from 'react-hook-form';

import { FormControllerContext } from 'shared/hook-form/form-controller';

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
  refetchBalance: ReturnType<typeof vi.fn>;
  stateQuery: StateQuery;
};

const state = vi.hoisted((): MockState => ({
  bulkWithdraw: vi.fn(async () => false),
  refetchBalance: vi.fn(),
  stateQuery: { isLoading: false, isError: false },
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ refetchQueries: vi.fn() }),
}));
vi.mock('modules/web3', () => ({
  useDappStatus: () => ({ isDappActive: true, isWalletConnected: true }),
}));
// Mocks for the preview hook
vi.mock('shared/hooks', () => ({ useDebouncedValue: <T,>(value: T) => value }));
vi.mock('shared/hooks/use-eth-usd', () => ({
  useEthUsd: () => ({ isLoading: false }),
}));
vi.mock('features/earn/vault-eth/consts', () => ({
  ETH_VAULT_QUERY_SCOPE: 'earn-vault-eth',
}));
vi.mock('../../../hooks/use-ggv-available', () => ({
  useGGVAvailable: () => ({ isGGVAvailable: true, isWithdrawEnabled: true }),
}));
vi.mock('../../../hooks/use-ggv-position', () => ({
  useGGVPosition: () => ({
    data: { sharesBalance: AMOUNT },
    refetch: state.refetchBalance,
  }),
}));
vi.mock('../../hooks/use-ggv-shares-state', () => ({
  useGGVUserShareState: () => ({ isLoading: false, data: undefined }),
}));
vi.mock('../../hooks/use-is-unlocked', () => ({ useIsUnlocked: () => false }));
vi.mock('../../hooks/use-ggv-bulk-withdrawal-state', () => ({
  useGGVBulkWithdrawalState: () => state.stateQuery,
}));
vi.mock('../../hooks/use-ggv-bulk-withdraw', () => ({
  useGGVBulkWithdraw: () => ({ withdrawGGV: state.bulkWithdraw }),
}));

import { GGVWithdrawFormProvider, useGGVWithdrawForm } from '..';
import { useGGVPreviewWithdrawal } from '../../hooks/use-ggv-preview-withdrawal';

// Renders the real provider with the form, the preview and the submit callback
const render = () => {
  const result = {} as {
    form: ReturnType<typeof useGGVWithdrawForm>;
    // The submit button reads this
    isFormDisabled?: boolean;
    preview: ReturnType<typeof useGGVPreviewWithdrawal>;
    onSubmit?: (values: { amount: bigint }) => Promise<boolean>;
  };
  const Probe = () => {
    result.form = useGGVWithdrawForm();
    result.isFormDisabled = useFormState().disabled;
    result.preview = useGGVPreviewWithdrawal(AMOUNT);
    result.onSubmit = useContext(FormControllerContext)?.onSubmit;
    return null;
  };
  renderToStaticMarkup(
    <GGVWithdrawFormProvider>
      <Probe />
    </GGVWithdrawFormProvider>,
  );
  return result;
};

// Submits the form like the submit button does
const renderAndSubmit = async () => {
  const result = render();
  await result.onSubmit?.({ amount: AMOUNT });
};

beforeEach(() => {
  vi.clearAllMocks();
  state.stateQuery = { isLoading: false, isError: false };
});

describe('GGVWithdrawFormProvider submit', () => {
  it('sends the instant WETH withdraw', async () => {
    await renderAndSubmit();

    expect(state.bulkWithdraw).toHaveBeenCalledWith({ amount: AMOUNT });
  });

  it('refetches the form data after a failed withdraw', async () => {
    state.bulkWithdraw.mockResolvedValue(false);

    await renderAndSubmit();

    // The form then shows why, e.g. no liquidity left
    expect(state.refetchBalance).toHaveBeenCalledTimes(1);
  });
});

describe('GGVWithdrawFormProvider state read failure', () => {
  it('disables the form and stops the preview after an initial read failure', () => {
    state.stateQuery = { isLoading: false, isError: true };

    const { form, isFormDisabled, preview } = render();

    expect(form).toMatchObject({
      isLoading: false,
      canWithdraw: false,
      reason: 'state-unavailable',
    });
    expect(isFormDisabled).toBe(true);
    // No endless spinner: there is no rate to wait for
    expect(preview.isLoading).toBe(false);
    expect(preview.data.assets).toBeUndefined();
  });

  it.each([
    ['a retry succeeds', { isLoading: false, isError: false }],
    ['a refetch fails with cached data', { isLoading: false, isError: true }],
  ])('keeps the form working when %s', (_, query) => {
    state.stateQuery = { ...query, data: BULK_STATE };

    const { form, isFormDisabled, preview } = render();

    expect(form).toMatchObject({ canWithdraw: true, reason: null });
    // The amount input checks the amount again when these change
    expect(form).toMatchObject({
      withdrawCapacity: BULK_STATE.withdrawCapacity,
      minimumShares: BULK_STATE.minimumShares,
    });
    expect(isFormDisabled).toBe(false);
    // 1 GG at 2 WETH per share
    expect(preview).toMatchObject({
      isLoading: false,
      data: { assets: 2n * AMOUNT },
    });
  });
});
