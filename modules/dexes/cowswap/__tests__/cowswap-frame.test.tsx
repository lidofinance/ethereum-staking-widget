import { renderToStaticMarkup } from 'react-dom/server';
import { mainnet } from 'viem/chains';

import { createCowswapProfile } from '../profile';
import { TEST_PROFILE_CONFIG } from '../guards/tx/__tests__/fixtures';

const state = vi.hoisted(() => ({
  params: undefined as Record<string, unknown> | undefined,
}));

vi.mock('@cowprotocol/widget-react', () => ({
  TradeType: { SWAP: 'swap' },
  CowSwapWidget: ({ params }: { params: Record<string, unknown> }) => {
    state.params = params;
    return null;
  },
}));
vi.mock('modules/web3', () => ({
  useDappStatus: () => ({
    address: undefined,
    chainId: mainnet.id,
    isTestnet: false,
    supportedChainIds: [mainnet.id],
    requestChangeChain: vi.fn(),
  }),
}));
vi.mock('styled-components', async (importOriginal) => ({
  ...(await importOriginal<typeof import('styled-components')>()),
  useTheme: () => ({ name: 'light' }),
}));
vi.mock('../hooks', () => ({
  useCowSwapEthereumProvider: () => ({
    provider: undefined,
    isProviderPending: false,
  }),
  useCspBlocked: () => undefined,
  useIsGhAvailable: () => true,
  useRefetchBalances: () => vi.fn(),
  useLoadingStates: () => ({
    isLoading: false,
    isLoaded: true,
    onLoaded: vi.fn(),
    onError: vi.fn(),
    triggerRefresh: vi.fn(),
    refreshId: 0,
  }),
}));
vi.mock('../guards/trade', () => ({
  useTradeGuard: () => ({}),
  TradeGuardModal: () => null,
}));
vi.mock('../guards/signed-order', () => ({
  useSignedOrderModal: () => ({ state: undefined, controls: {} }),
  SignedOrderModal: () => null,
}));
vi.mock('../styles', () => ({
  DexWrapper: ({ children }: { children: React.ReactNode }) => children,
  LoaderCover: () => null,
}));

import { CowswapFrame } from '../cowswap-frame';

describe('CowswapFrame', () => {
  it('passes the profile prioritized tokens to the widget', () => {
    const profile = createCowswapProfile({
      ...TEST_PROFILE_CONFIG,
      prioritizedTokens: [{ key: 'ldo' }],
    });

    renderToStaticMarkup(<CowswapFrame profile={profile} />);

    expect(profile.prioritizedTokens[mainnet.id]).toHaveLength(1);
    expect(state.params?.prioritizedTokens).toBe(profile.prioritizedTokens);
  });
});
