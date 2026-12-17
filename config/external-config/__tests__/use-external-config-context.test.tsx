import { renderToStaticMarkup } from 'react-dom/server';

import { makeLendPolicy } from 'features/lend/access/__tests__/fixtures';

import { useExternalConfigContext } from '../use-external-config-context';
import { getQaMockManifestEntry } from '../qa-mock';
import { getLocalFallbackManifest } from '../utils';
import { parseProductsUrlState } from '../products';
import type { ExternalConfig, ManifestEntry } from '../types';

const state = vi.hoisted(() => ({
  ipfsMode: false,
  status: 'success',
  internal:
    undefined as ManifestEntry['config']['products']['lend']['internal'],
  appFlag: undefined as string | undefined,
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

vi.mock('react-router', () => ({
  useSearchParams: () => [new URLSearchParams(state.productParams)],
}));

vi.mock('../qa-mock', () => ({ getQaMockManifestEntry: vi.fn() }));

vi.mock('providers/app-flag', () => ({ useAppFlag: () => state.appFlag }));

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
    if (state.status === 'pending') return { isSuccess: false };
    const entry = getLocalFallbackManifest()['1'];
    return {
      isSuccess: state.status === 'success',
      data: {
        ...entry,
        config: {
          ...entry?.config,
          products: entry && {
            ...entry.config.products,
            lend: { ...entry.config.products.lend, internal: state.internal },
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

const render = (embedded?: unknown): ExternalConfig => {
  let result: ExternalConfig | undefined;
  const Probe = () => {
    result = useExternalConfigContext(embedded);
    return null;
  };
  renderToStaticMarkup(<Probe />);
  return result as ExternalConfig;
};

describe('useExternalConfigContext runtime overrides', () => {
  beforeEach(() => {
    state.ipfsMode = false;
    state.appFlag = undefined;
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

describe('effective Lend policy', () => {
  const internal = makeLendPolicy();

  beforeEach(() => {
    state.ipfsMode = false;
    state.appFlag = undefined;
    state.productParams = [];
    state.internal = internal;
    state.status = 'success';
  });

  it('only accepts a successful query and drops prior data on a failed refetch', () => {
    state.status = 'pending';
    const embedded = {
      baseConfig: {
        products: { lend: { disabled: false, showNew: true, internal } },
      },
      '1': { leastSafeVersion: '1.0.0' },
    };
    expect(render(embedded).products.lend).toEqual({
      disabled: false,
      showNew: true,
    });
    expect(render().products.lend.internal).toBeUndefined();
    state.status = 'success';
    expect(render().products.lend.internal).toEqual(internal);
    state.internal = { ...internal, disabled: true };
    expect(render().products.lend.internal?.disabled).toBe(true);
    state.status = 'error';
    expect(render().products.lend.internal).toBeUndefined();
  });

  it('never promotes an old manifest or a QA override to internal access', () => {
    const qa = render().fetchMeta.data;
    state.internal = undefined;
    expect(render().products.lend.internal).toBeUndefined();
    vi.mocked(getQaMockManifestEntry).mockReturnValueOnce(qa);
    expect(render().products.lend.internal).toBeUndefined();
  });

  it('keeps the existing IPFS link without granting internal access', () => {
    state.ipfsMode = true;
    const { lend } = render().products;
    expect(lend.disabled).toBe(false);
    expect(lend.internal).toBeUndefined();
  });

  it('checks Ledger Live before the flag effect and when the query disappears', () => {
    state.productParams = [['app', 'ledger-live']];
    expect(render().products.lend.internal).toBeUndefined();
    state.productParams = [];
    state.appFlag = 'ledger-live';
    expect(render().products.lend.internal).toBeUndefined();
  });

  it('respects disabled and repeated product filters', () => {
    state.productParams = [['lend', 'disabled']];
    expect(render().products.lend.internal).toBeUndefined();
    state.productParams = [
      ['product', 'stake'],
      ['product', 'portfolio'],
    ];
    expect(render().products.lend.internal).toBeUndefined();
  });
});
