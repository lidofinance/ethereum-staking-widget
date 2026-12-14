import localManifest from 'REMOTE_CONFIG_MANIFEST.json';

import { getFallbackedManifestEntry } from '../frontend-fallback';
import { ManifestSchema } from '../validate';

const validEntry = {
  leastSafeVersion: '1.0.0',
};

describe('getFallbackedManifestEntry', () => {
  it('uses baseConfig values from the remote manifest', () => {
    const entry = getFallbackedManifestEntry(
      {
        baseConfig: {
          products: {
            earn: {
              allocation: {
                labelAllowList: ['Aave', 'wstETH'],
              },
            },
          },
        },
        '1': validEntry,
      },
      '1',
    );

    expect(entry.config.products.earn.allocation.labelAllowList).toEqual([
      'aave',
      'wsteth',
    ]);
  });

  it('uses an empty config extension when baseConfig has none', () => {
    const entry = getFallbackedManifestEntry(
      { baseConfig: {}, '1': validEntry },
      '1',
    );

    expect(entry.config.products.earn.allocation.labelAllowList).toEqual([]);
  });

  it.each([
    { reason: 'the remote manifest is invalid', manifest: {} },
    {
      reason: 'the remote manifest has no entry for the requested network',
      manifest: { baseConfig: {}, '560048': validEntry },
    },
  ])('uses the local entry when $reason', ({ manifest }) => {
    const entry = getFallbackedManifestEntry(manifest, '1');

    expect(entry).toEqual(ManifestSchema.parse(localManifest)['1']);
  });

  it('allows a network config to replace a baseConfig array', () => {
    const entry = getFallbackedManifestEntry(
      {
        baseConfig: {
          products: {
            earn: { allocation: { labelAllowList: ['base-value'] } },
          },
        },
        '1': {
          ...validEntry,
          config: {
            products: {
              earn: { allocation: { labelAllowList: ['network-value'] } },
            },
          },
        },
      },
      '1',
    );

    expect(entry.config.products.earn.allocation.labelAllowList).toEqual([
      'network-value',
    ]);
  });

  it('treats an explicitly empty network array as authoritative', () => {
    const entry = getFallbackedManifestEntry(
      {
        baseConfig: {
          products: {
            earn: { allocation: { labelAllowList: ['base-value'] } },
          },
        },
        '1': {
          ...validEntry,
          config: {
            products: { earn: { allocation: { labelAllowList: [] } } },
          },
        },
      },
      '1',
    );

    expect(entry.config.products.earn.allocation.labelAllowList).toEqual([]);
  });
});
