// server admission, page props and the browser must read the same entry: on
// an override deployment, the override one
vi.mock('config', () => ({
  config: { defaultChain: 1, manifestOverride: 'staging' },
}));

import { ManifestSchema } from '../validate';
import {
  getConfiguredManifestKey,
  getStakingRedirect,
  shouldRedirectToRoot,
} from '../utils';

const manifest = (base: boolean, override: boolean) =>
  ManifestSchema.parse({
    baseConfig: {},
    '1': {
      leastSafeVersion: '1.0.0',
      config: { products: { earn: { disabled: base } } },
    },
    '1-staging': {
      leastSafeVersion: '1.0.0',
      config: { products: { earn: { disabled: override } } },
    },
  });

describe('getConfiguredManifestKey', () => {
  it('derives the entry key from the configured chain and override', () => {
    expect(getConfiguredManifestKey()).toBe('1-staging');
  });
});

describe('shouldRedirectToRoot on an override deployment', () => {
  it('admits a route the override entry enables, whatever the base says', () => {
    expect(shouldRedirectToRoot('/earn', manifest(true, false))).toBe(false);
  });

  it('redirects a route the override entry disables, whatever the base says', () => {
    expect(shouldRedirectToRoot('/earn', manifest(false, true))).toBe(true);
  });

  it('does not redirect when the override entry is missing', () => {
    const baseOnly = {
      baseConfig: {},
      '1': {
        leastSafeVersion: '1.0.0',
        config: { products: { earn: { disabled: true } } },
      },
    } as unknown as Parameters<typeof shouldRedirectToRoot>[1];
    expect(shouldRedirectToRoot('/earn', baseOnly)).toBe(false);
  });
});

describe('getStakingRedirect', () => {
  const entry = (config: unknown) => {
    const parsed = ManifestSchema.parse({
      baseConfig: {},
      '1': { leastSafeVersion: '1.0.0', config },
    })['1'];
    if (!parsed) throw new Error('no entry');
    return parsed;
  };

  it('stays while stake is on', () => {
    expect(getStakingRedirect(entry({}))).toBeNull();
  });

  it('goes to the first product left while stake is off', () => {
    expect(
      getStakingRedirect(entry({ products: { stake: { disabled: true } } })),
    ).toBe('/earn');
    expect(
      getStakingRedirect(
        entry({
          products: { stake: { disabled: true }, earn: { disabled: true } },
        }),
      ),
    ).toBe('/swap');
  });

  it('stays when no other product is left', () => {
    expect(
      getStakingRedirect(
        entry({
          products: {
            stake: { disabled: true },
            earn: { disabled: true },
            swap: { disabled: true },
            portfolio: { disabled: true },
          },
        }),
      ),
    ).toBeNull();
  });
});
