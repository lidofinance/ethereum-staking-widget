import { renderToStaticMarkup } from 'react-dom/server';

import { useExternalConfigContext } from '../use-external-config-context';
import { getLocalFallbackManifest } from '../utils';
import { parseProductsUrlState } from '../products';
import type { ExternalConfig } from '../types';

const state = vi.hoisted(() => ({
  ipfsMode: false,
  appFlag: undefined as string | undefined,
  appQueryParam: undefined as string | undefined,
  earnDisabled: false,
  isStakeOffRemotely: false,
  isPortfolioOffRemotely: false,
  productParams: [] as [string, string][],
}));

vi.mock('config', () => ({
  config: {
    get ipfsMode() {
      return state.ipfsMode;
    },
    defaultChain: 1,
    useConfigManifestFile: true,
  },
}));

vi.mock('providers/app-flag', () => ({ useAppFlag: () => state.appFlag }));

vi.mock('react-router', () => ({
  useSearchParams: () => [
    new URLSearchParams(state.appQueryParam && { app: state.appQueryParam }),
  ],
}));

vi.mock('features/earn/shared/hooks/use-earn-state', () => ({
  useEarnRuntimeState: () => ({
    isEarnDisabledByRuntimeContext: state.earnDisabled,
  }),
}));

vi.mock('../use-products-url-state', () => ({
  useProductsUrlState: () => parseProductsUrlState(state.productParams),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => {
    const entry = getLocalFallbackManifest()['1'];
    return {
      data: {
        ...entry,
        config: {
          ...entry?.config,
          products: entry && {
            ...entry.config.products,
            stake: {
              ...entry.config.products.stake,
              disabled: state.isStakeOffRemotely,
            },
            portfolio: { disabled: state.isPortfolioOffRemotely },
          },
        },
      },
    };
  },
}));

const render = (): ExternalConfig => {
  let result: ExternalConfig | undefined;
  const Probe = () => {
    result = useExternalConfigContext(undefined);
    return null;
  };
  renderToStaticMarkup(<Probe />);
  return result as ExternalConfig;
};

describe('useExternalConfigContext runtime overrides', () => {
  beforeEach(() => {
    state.ipfsMode = false;
    state.appFlag = undefined;
    state.appQueryParam = undefined;
    state.earnDisabled = false;
    state.isStakeOffRemotely = false;
    state.isPortfolioOffRemotely = false;
    state.productParams = [];
  });

  it('disables /portfolio in IPFS mode', () => {
    state.ipfsMode = true;
    expect(render().products.portfolio.disabled).toBe(true);
  });

  it('disables /portfolio in Ledger Live', () => {
    state.appFlag = 'ledger-live';
    expect(render().products.portfolio.disabled).toBe(true);
  });

  it('keeps /portfolio enabled when the manifest enables it', () => {
    expect(render().products.portfolio.disabled).toBe(false);
  });

  it('keeps /portfolio disabled when the manifest disables it', () => {
    state.isPortfolioOffRemotely = true;
    expect(render().products.portfolio.disabled).toBe(true);
  });

  it('applies Ledger Live restrictions from the URL on the first render', () => {
    state.appQueryParam = 'ledger-live';
    const { products } = render();
    expect(products.swap.disabled).toBe(true);
    expect(products.portfolio.disabled).toBe(true);
  });

  it('disables Swap but not Earn in Ledger Live', () => {
    state.appFlag = 'ledger-live';
    const { products } = render();
    expect(products.swap.disabled).toBe(true);
    expect(products.earn.disabled).toBe(false);
  });

  it('disables Earn by runtime context without touching Swap', () => {
    state.earnDisabled = true;
    const { products } = render();
    expect(products.earn.disabled).toBe(true);
    expect(products.swap.disabled).toBe(false);
  });

  it('disables both Earn and Swap in IPFS mode', () => {
    state.ipfsMode = true;
    const { products } = render();
    expect(products.earn.disabled).toBe(true);
    expect(products.swap.disabled).toBe(true);
  });

  it('shows the Lend link the manifest enables', () => {
    expect(render().products.lend.disabled).toBe(false);
  });

  it('hides the Lend link in Ledger Live', () => {
    state.appFlag = 'ledger-live';
    expect(render().products.lend.disabled).toBe(true);
  });
});

describe('useExternalConfigContext stake product', () => {
  beforeEach(() => {
    state.ipfsMode = false;
    state.appFlag = undefined;
    state.appQueryParam = undefined;
    state.earnDisabled = false;
    state.isStakeOffRemotely = false;
    state.isPortfolioOffRemotely = false;
    state.productParams = [];
  });

  it('is on by default', () => {
    expect(render().products.stake.disabled).toBe(false);
  });

  it('is off remotely; Portfolio, a product of its own, stays', () => {
    state.isStakeOffRemotely = true;
    const { products } = render();
    expect(products.stake.disabled).toBe(true);
    expect(products.portfolio.disabled).toBe(false);
  });

  it('is off by `?stake=disabled`', () => {
    state.productParams = [['stake', 'disabled']];
    expect(render().products.stake.disabled).toBe(true);
  });

  it('stays on when Earn and Swap are off too', () => {
    state.isStakeOffRemotely = true;
    state.ipfsMode = true;
    expect(render().products.stake.disabled).toBe(false);
  });
});
