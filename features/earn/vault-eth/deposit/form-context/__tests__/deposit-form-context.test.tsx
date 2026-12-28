import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { VaultQuote } from 'modules/mellow-meta-vaults/utils/quote';

import { EthVaultDepositFormProvider } from '../deposit-form-context';

type DepositHookArgs = { shownQuote: unknown; refetchQuote: unknown };

// the quote the preview hook hands out, and its refetch
const { SHOWN_QUOTE, refetchQuote, useEthVaultDeposit } = vi.hoisted(() => ({
  SHOWN_QUOTE: { amountIn: 10n, amountOut: 9n } satisfies VaultQuote,
  refetchQuote: vi.fn(),
  useEthVaultDeposit: vi.fn((_args: DepositHookArgs) => ({ deposit: vi.fn() })),
}));

vi.mock('features/earn/vault-eth/deposit/hooks/use-deposit', () => ({
  useEthVaultDeposit,
}));
vi.mock('features/earn/vault-eth/deposit/hooks/use-preview-deposit', () => ({
  useEthVaultPreviewDeposit: () => ({ quote: SHOWN_QUOTE, refetchQuote }),
}));
vi.mock('features/earn/vault-eth/deposit/hooks/use-deposit-balance', () => ({
  useEthVaultDepositBalance: () => undefined,
  readEthVaultDepositBalances: vi.fn(),
}));
vi.mock('features/earn/vault-eth/deposit/deposit-blocked-message', () => ({
  useEthVaultDepositBlockedMessage: () => undefined,
}));
vi.mock('features/earn/vault-eth/hooks/use-vault-available', () => ({
  useEthVaultAvailable: () => ({ isEthVaultAvailable: true }),
}));
vi.mock('modules/web3', async (importOriginal) => ({
  ...(await importOriginal<typeof import('modules/web3')>()),
  useDappStatus: () => ({ isDappActive: true, isWalletConnected: true }),
}));
vi.mock('wagmi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('wagmi')>()),
  useConfig: () => ({}),
}));
vi.mock('shared/hooks/use-query-values-form', () => ({
  useQueryParamsReferralForm: () => undefined,
  useQueryParamsTokenForm: () => undefined,
}));

describe('EthVaultDepositFormProvider', () => {
  it('holds the deposit to the quote the form displays', () => {
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <EthVaultDepositFormProvider />
      </QueryClientProvider>,
    );

    expect(useEthVaultDeposit).toHaveBeenCalled();
    const args = useEthVaultDeposit.mock.lastCall?.[0];
    expect(args?.shownQuote).toBe(SHOWN_QUOTE);
    expect(args?.refetchQuote).toBe(refetchQuote);
  });
});
