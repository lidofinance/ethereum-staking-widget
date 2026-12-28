import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { VaultQuote } from 'modules/mellow-meta-vaults/utils/quote';

import { UsdVaultDepositFormProvider } from '../deposit-form-context';

type DepositHookArgs = { shownQuote: unknown; refetchQuote: unknown };

// the quote the preview hook hands out, and its refetch
const { SHOWN_QUOTE, refetchQuote, useUsdVaultDeposit } = vi.hoisted(() => ({
  SHOWN_QUOTE: { amountIn: 10n, amountOut: 9n } satisfies VaultQuote,
  refetchQuote: vi.fn(),
  useUsdVaultDeposit: vi.fn((_args: DepositHookArgs) => ({ deposit: vi.fn() })),
}));

vi.mock('features/earn/vault-usd/deposit/hooks/use-deposit', () => ({
  useUsdVaultDeposit,
}));
vi.mock('features/earn/vault-usd/deposit/hooks/use-preview-deposit', () => ({
  useUsdVaultPreviewDeposit: () => ({ quote: SHOWN_QUOTE, refetchQuote }),
}));
vi.mock('features/earn/vault-usd/deposit/deposit-blocked-message', () => ({
  useUsdVaultDepositBlockedMessage: () => undefined,
}));
vi.mock('features/earn/vault-usd/hooks/use-vault-available', () => ({
  useUsdVaultAvailable: () => ({ isUsdVaultAvailable: true }),
}));
vi.mock('features/earn/shared/vault-form-ui', () => ({
  useVaultFormStatus: () => ({ hasWallet: true }),
}));
vi.mock('modules/web3', async (importOriginal) => ({
  ...(await importOriginal<typeof import('modules/web3')>()),
  useDappStatus: () => ({ isDappActive: true, chainId: 1 }),
  useStablecoinBalance: () => ({ data: undefined }),
}));
vi.mock('wagmi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('wagmi')>()),
  useConfig: () => ({}),
}));
vi.mock('shared/hooks/use-query-values-form', () => ({
  useQueryParamsReferralForm: () => undefined,
  useQueryParamsTokenForm: () => undefined,
}));

describe('UsdVaultDepositFormProvider', () => {
  it('holds the deposit to the quote the form displays', () => {
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <UsdVaultDepositFormProvider />
      </QueryClientProvider>,
    );

    expect(useUsdVaultDeposit).toHaveBeenCalled();
    const args = useUsdVaultDeposit.mock.lastCall?.[0];
    expect(args?.shownQuote).toBe(SHOWN_QUOTE);
    expect(args?.refetchQuote).toBe(refetchQuote);
  });
});
