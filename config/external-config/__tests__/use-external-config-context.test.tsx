import LocalManifest from 'REMOTE_CONFIG_MANIFEST.json';
import { renderHook } from 'features/stake/shared/__tests__/stake-test-utils';

import { parseProductsUrlState } from '../products';
import { useExternalConfigContext } from '../use-external-config-context';

const { appFlag } = vi.hoisted(() => ({
  appFlag: { value: undefined as string | undefined },
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: undefined }),
}));
vi.mock('providers/app-flag', () => ({ useAppFlag: () => appFlag.value }));
vi.mock('features/earn/shared/hooks/use-earn-state', () => ({
  useEarnRuntimeState: () => ({ isEarnDisabledByRuntimeContext: false }),
}));
vi.mock('../use-products-url-state', () => ({
  useProductsUrlState: () => parseProductsUrlState([]),
}));

// the local manifest with the link switched on, whatever the file says
const prefetchedManifest = {
  ...LocalManifest,
  baseConfig: { ...LocalManifest.baseConfig, lendLink: { enabled: true } },
};

const isLendLinkEnabled = () =>
  renderHook(() => useExternalConfigContext(prefetchedManifest)).lendLink
    .enabled;

describe('useExternalConfigContext lendLink', () => {
  afterEach(() => {
    appFlag.value = undefined;
  });

  it('keeps the link enabled by the manifest', () => {
    expect(isLendLinkEnabled()).toBe(true);
  });

  it('hides the link in Ledger Live', () => {
    appFlag.value = 'ledger-live';
    expect(isLendLinkEnabled()).toBe(false);
  });

  it('keeps the link for other app flags', () => {
    appFlag.value = 'other-app';
    expect(isLendLinkEnabled()).toBe(true);
  });
});
