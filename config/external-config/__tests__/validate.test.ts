import { ManifestSchema } from '../validate';
import { PRODUCTS } from '../product-names';

const validEntry = {
  leastSafeVersion: '1.0.0',
};

const parseManifest = (manifest: unknown) =>
  ManifestSchema.parse(
    typeof manifest === 'object' && manifest !== null
      ? { baseConfig: {}, ...manifest }
      : manifest,
  );

describe('ManifestSchema', () => {
  describe('top-level key filtering', () => {
    it('accepts valid chain id keys', () => {
      const result = parseManifest({
        '1': validEntry,
        '137': validEntry,
      });
      expect(result).toHaveProperty('1');
      expect(result).toHaveProperty('137');
    });

    it('accepts chain id with suffix', () => {
      const result = parseManifest({ '1-staging': validEntry });
      expect(result).toHaveProperty('1-staging');
    });

    it('filters out keys starting with 0', () => {
      const result = parseManifest({
        '0': validEntry,
        '01': validEntry,
        '1': validEntry,
      });
      expect(result).not.toHaveProperty('0');
      expect(result).not.toHaveProperty('01');
      expect(result).toHaveProperty('1');
    });

    it('filters out non-numeric keys (forward compatibility)', () => {
      const result = parseManifest({ foo: validEntry, '1': validEntry });
      expect(result).not.toHaveProperty('foo');
      expect(result).toHaveProperty('1');
    });

    it('ignores unknown top-level keys instead of throwing', () => {
      expect(() =>
        parseManifest({ unknownKey: validEntry, '1': validEntry }),
      ).not.toThrow();
    });

    it('requires baseConfig', () => {
      expect(() => ManifestSchema.parse({ '1': validEntry })).toThrow();
    });

    it('throws for non-object input', () => {
      expect(() => parseManifest('not-an-object')).toThrow();
      expect(() => parseManifest(42)).toThrow();
      expect(() => parseManifest(null)).toThrow();
    });
  });

  describe('ManifestEntry', () => {
    it('requires leastSafeVersion', () => {
      expect(() => parseManifest({ '1': {} })).toThrow();
    });

    it('accepts entry with only leastSafeVersion', () => {
      const result = parseManifest({
        '1': { leastSafeVersion: '1.0.0' },
      });
      expect(result['1']?.leastSafeVersion).toBe('1.0.0');
    });

    it('accepts optional cid and ens fields', () => {
      const result = parseManifest({
        '1': { leastSafeVersion: '1.0.0', cid: 'Qm123', ens: 'lido.eth' },
      });
      expect(result['1']?.cid).toBe('Qm123');
      expect(result['1']?.ens).toBe('lido.eth');
    });

    it('defaults config to empty defaults when omitted', () => {
      const result = parseManifest({ '1': validEntry });
      const config = result['1']?.config;
      expect(config).toBeDefined();
      expect(config?.products.stake.withdrawals.dex).toEqual({
        integration: 'cowswap',
        enabled: true,
      });
      expect(config?.featureFlags).toEqual({});
      expect(config?.products.earn).toEqual({
        disabled: false,
        vaults: [],
        allocation: { labelAllowList: [], hiddenIds: [] },
        smartSuggest: { enabled: false },
        banners: { infoBanner: { enabled: false } },
      });
    });
  });

  describe('baseConfig.products.earn.allocation.labelAllowList', () => {
    it('normalizes words and removes duplicates', () => {
      const result = parseManifest({
        baseConfig: {
          products: {
            earn: {
              allocation: {
                labelAllowList: ['Aave', 'aave', 'wstETH'],
              },
            },
          },
        },
        '1': validEntry,
      });

      expect(result.baseConfig.products.earn.allocation.labelAllowList).toEqual(
        ['aave', 'wsteth'],
      );
      expect(
        result['1']?.config.products.earn.allocation.labelAllowList,
      ).toEqual(['aave', 'wsteth']);
    });

    it('rejects entries containing multiple words or slash separators', () => {
      expect(() =>
        parseManifest({
          baseConfig: {
            products: {
              earn: { allocation: { labelAllowList: ['Aave levered'] } },
            },
          },
          '1': validEntry,
        }),
      ).toThrow();

      expect(() =>
        parseManifest({
          baseConfig: {
            products: {
              earn: { allocation: { labelAllowList: ['wstETH/ETH'] } },
            },
          },
          '1': validEntry,
        }),
      ).toThrow();
    });
  });

  describe('baseConfig.products.earn.allocation.hiddenIds', () => {
    it('trims IDs and removes duplicates', () => {
      const result = parseManifest({
        baseConfig: {
          products: {
            earn: {
              allocation: {
                hiddenIds: [' vault-a ', 'vault-a', 'vault-b'],
              },
            },
          },
        },
        '1': validEntry,
      });

      expect(result['1']?.config.products.earn.allocation.hiddenIds).toEqual([
        'vault-a',
        'vault-b',
      ]);
    });

    it('rejects empty IDs', () => {
      expect(() =>
        parseManifest({
          baseConfig: {
            products: { earn: { allocation: { hiddenIds: ['  '] } } },
          },
          '1': validEntry,
        }),
      ).toThrow();
    });
  });

  describe('baseConfig overrides', () => {
    it('recursively merges partial earn allocation overrides', () => {
      const result = parseManifest({
        baseConfig: {
          products: {
            earn: {
              allocation: {
                labelAllowList: ['base-label'],
                hiddenIds: ['base-id'],
              },
            },
          },
        },
        '1': {
          ...validEntry,
          config: {
            products: {
              earn: {
                allocation: {
                  hiddenIds: ['network-id'],
                },
              },
            },
          },
        },
      });

      expect(result['1']?.config.products.earn.allocation).toEqual({
        labelAllowList: ['base-label'],
        hiddenIds: ['network-id'],
      });
    });

    it('recursively merges nested network config objects', () => {
      const result = parseManifest({
        baseConfig: {
          featureFlags: {
            holidayDecorEnabled: true,
          },
          products: {
            stake: { withdrawals: { forceAllowance: true } },
          },
        },
        '1': {
          ...validEntry,
          config: {
            featureFlags: { holidayDecorEnabled: false },
            products: { stake: { withdrawals: { disabled: true } } },
          },
        },
      });

      expect(result['1']?.config.featureFlags).toEqual({
        holidayDecorEnabled: false,
      });
      expect(result['1']?.config.products.stake.withdrawals).toMatchObject({
        disabled: true,
        forceAllowance: true,
      });
    });

    it('replaces base arrays with network arrays', () => {
      const result = parseManifest({
        baseConfig: {
          products: { earn: { vaults: [{ name: 'eth' }, { name: 'usd' }] } },
        },
        '1': {
          ...validEntry,
          config: {
            products: { earn: { vaults: [{ name: 'usd' }] } },
          },
        },
      });

      expect(
        result['1']?.config.products.earn.vaults.map(({ name }) => name),
      ).toEqual(['usd']);
    });

    it('inherits baseConfig when a network config is omitted', () => {
      const result = parseManifest({
        baseConfig: {
          featureFlags: { holidayDecorEnabled: true },
        },
        '1': validEntry,
      });

      expect(result['1']?.config.featureFlags.holidayDecorEnabled).toBe(true);
    });

    it('does not allow special object keys to mutate prototypes', () => {
      const manifest = JSON.parse(`{
        "baseConfig": { "__proto__": { "polluted": true } },
        "1": { "leastSafeVersion": "1.0.0", "config": {} }
      }`);

      parseManifest(manifest);

      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });
  });

  describe('config.products.stake.withdrawals.dex', () => {
    it('defaults to enabled cowswap when omitted', () => {
      const result = parseManifest({
        '1': { ...validEntry, config: {} },
      });
      expect(result['1']?.config?.products.stake.withdrawals.dex).toEqual({
        integration: 'cowswap',
        enabled: true,
      });
    });

    it('accepts valid cowswap integration', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              stake: {
                withdrawals: { dex: { integration: 'cowswap', enabled: true } },
              },
            },
          },
        },
      });
      expect(result['1']?.config?.products.stake.withdrawals.dex).toEqual({
        integration: 'cowswap',
        enabled: true,
      });
    });

    it('defaults enabled to true when not specified', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              stake: { withdrawals: { dex: { integration: 'cowswap' } } },
            },
          },
        },
      });
      expect(result['1']?.config?.products.stake.withdrawals.dex?.enabled).toBe(
        true,
      );
    });

    it('ignores unrecognized integration key and returns default (forward compatibility)', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              stake: {
                withdrawals: { dex: { integration: 'unknown', enabled: true } },
              },
            },
          },
        },
      });
      expect(result['1']?.config?.products.stake.withdrawals.dex).toEqual({
        integration: 'cowswap',
        enabled: false,
      });
    });
  });

  describe('config.products.earn.vaults', () => {
    const validVault = { name: 'eth' };

    it('accepts valid vault entries', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: { products: { earn: { vaults: [validVault] } } },
        },
      });
      expect(result['1']?.config?.products.earn.vaults).toHaveLength(1);
      expect(result['1']?.config?.products.earn.vaults[0].name).toBe('eth');
    });

    it('filters out entries with unknown vault names (forward compatibility)', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              earn: { vaults: [validVault, { name: 'future-vault-type' }] },
            },
          },
        },
      });
      expect(result['1']?.config?.products.earn.vaults).toHaveLength(1);
    });

    it('throws on duplicate vault names', () => {
      expect(() =>
        parseManifest({
          '1': {
            ...validEntry,
            config: {
              products: { earn: { vaults: [validVault, validVault] } },
            },
          },
        }),
      ).toThrow();
    });

    it('applies defaults for optional vault fields', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: { products: { earn: { vaults: [{ name: 'eth' }] } } },
        },
      });
      const vault = result['1']?.config?.products.earn.vaults[0];
      expect(vault?.deposit).toBe(true);
      expect(vault?.withdraw).toBe(true);
      expect(vault?.showNew).toBe(false);
      expect(vault?.deprecated).toBe(false);
      expect(vault?.disabled).toBe(false);
      expect(vault?.apy?.type).toBe('weekly');
    });

    it('accepts all valid vault names', () => {
      const names = ['ggv', 'dvv', 'strategy', 'eth', 'usd'] as const;
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: { earn: { vaults: names.map((name) => ({ name })) } },
          },
        },
      });
      expect(result['1']?.config?.products.earn.vaults).toHaveLength(5);
    });

    it('accepts valid apy types', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              earn: { vaults: [{ name: 'eth', apy: { type: 'daily' } }] },
            },
          },
        },
      });
      expect(result['1']?.config?.products.earn.vaults[0].apy?.type).toBe(
        'daily',
      );
    });

    it('filters out vault when apy object has invalid type', () => {
      // EarnVaultConfigApyEntrySchema preprocesses invalid apy to undefined,
      // then EarnVaultConfigApySchema fails on undefined — so the whole entry is dropped
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              earn: {
                vaults: [{ name: 'eth', apy: { type: 'invalid-type' } }],
              },
            },
          },
        },
      });
      expect(result['1']?.config?.products.earn.vaults).toHaveLength(0);
    });

    it('filters out vault when text field exceeds max length', () => {
      // EarnVaultListSchema preprocess drops entries failing EarnVaultConfigEntrySchema
      const longText = 'a'.repeat(251);
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              earn: {
                vaults: [{ name: 'eth', depositPauseReasonText: longText }],
              },
            },
          },
        },
      });
      expect(result['1']?.config?.products.earn.vaults).toHaveLength(0);
    });

    it('accepts text fields at max length boundary', () => {
      const maxText = 'a'.repeat(250);
      expect(() =>
        parseManifest({
          '1': {
            ...validEntry,
            config: {
              products: {
                earn: {
                  vaults: [{ name: 'eth', depositPauseReasonText: maxText }],
                },
              },
            },
          },
        }),
      ).not.toThrow();
    });

    it('filters vault with invalid schema fields rather than failing whole list', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              earn: {
                vaults: [
                  { name: 'eth' },
                  { name: 'usd', deposit: 'not-a-boolean' },
                ],
              },
            },
          },
        },
      });
      expect(result['1']?.config?.products.earn.vaults).toHaveLength(1);
      expect(result['1']?.config?.products.earn.vaults[0].name).toBe('eth');
    });
  });

  describe('config.products.stake.banners', () => {
    it('keeps each promo at its default without a section', () => {
      const result = parseManifest({ '1': validEntry });
      expect(result['1']?.config.products.stake.banners).toEqual({
        amountBanner: { enabled: false },
        swapBanner: { enabled: true },
        earnUpToBanner: { enabled: false },
        exploreEarnBanner: { enabled: true },
      });
    });

    it('takes explicit switches', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              stake: {
                banners: {
                  amountBanner: { enabled: true },
                  swapBanner: { enabled: false },
                },
              },
            },
          },
        },
      });
      const banners = result['1']?.config.products.stake.banners;
      expect(banners?.amountBanner.enabled).toBe(true);
      expect(banners?.swapBanner.enabled).toBe(false);
    });

    it('keeps the default for a malformed switch', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: {
              stake: {
                banners: { swapBanner: { enabled: 'no' }, amountBanner: 1 },
              },
            },
          },
        },
      });
      const banners = result['1']?.config.products.stake.banners;
      expect(banners?.swapBanner.enabled).toBe(true);
      expect(banners?.amountBanner.enabled).toBe(false);
    });

    it('has no switch for the Dual Governance warning', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            products: { stake: { banners: { dualGovernance: false } } },
          },
        },
      });
      expect(result['1']?.config.products.stake.banners).not.toHaveProperty(
        'dualGovernance',
      );
    });
  });

  describe('config.products.earn.banners.infoBanner', () => {
    const parseInfoBanner = (infoBanner: unknown) =>
      parseManifest({
        '1': {
          ...validEntry,
          config: { products: { earn: { banners: { infoBanner } } } },
        },
      })['1']?.config.products.earn.banners.infoBanner;

    it('stays off without texts when omitted', () => {
      expect(parseInfoBanner(undefined)).toEqual({ enabled: false });
    });

    it('takes the switch, the title and the text', () => {
      const maxText = 'a'.repeat(250);
      expect(
        parseInfoBanner({ enabled: true, title: maxText, text: maxText }),
      ).toEqual({ enabled: true, title: maxText, text: maxText });
    });

    it('keeps the default for a malformed switch', () => {
      expect(parseInfoBanner({ enabled: 'yes', text: 'Text' })).toEqual({
        enabled: false,
        text: 'Text',
      });
    });

    it.each([
      [
        'the text exceeds max length',
        { title: 'Title', text: 'a'.repeat(251) },
      ],
      ['a field has a non-string value', { title: 42, text: 'Text' }],
    ])('drops the texts but keeps the switch when %s', (_, texts) => {
      expect(parseInfoBanner({ enabled: true, ...texts })).toEqual({
        enabled: true,
      });
    });

    it('keeps the defaults for a malformed section', () => {
      const earn = parseManifest({
        '1': {
          ...validEntry,
          config: { products: { earn: { disabled: true, banners: 'on' } } },
        },
      })['1']?.config.products.earn;
      expect(earn?.disabled).toBe(true);
      expect(earn?.banners.infoBanner).toEqual({ enabled: false });
    });
  });

  describe('config.products.earn.smartSuggest', () => {
    it('takes an explicit switch', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: { products: { earn: { smartSuggest: { enabled: true } } } },
        },
      });
      expect(result['1']?.config.products.earn.smartSuggest.enabled).toBe(true);
    });

    it('stays off for a malformed switch', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: { products: { earn: { smartSuggest: true } } },
        },
      });
      expect(result['1']?.config.products.earn.smartSuggest.enabled).toBe(
        false,
      );
    });
  });

  describe('config.featureFlags', () => {
    it('accepts known feature flags', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            featureFlags: {
              ledgerLiveL2: true,
              holidayDecorEnabled: true,
            },
          },
        },
      });
      expect(result['1']?.config?.featureFlags?.ledgerLiveL2).toBe(true);
      expect(result['1']?.config?.featureFlags?.holidayDecorEnabled).toBe(true);
    });

    it('accepts manifests that still carry removed flag keys and strips them', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: {
            featureFlags: {
              removedLegacyFlag: false,
              holidayDecorEnabled: true,
            },
          },
        },
      });
      expect(result['1']?.config?.featureFlags).toEqual({
        holidayDecorEnabled: true,
      });
    });

    // An old remote config can still send a removed flag
    it('drops an unknown flag', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: { featureFlags: { ggvBulkWithdrawEnabled: true } },
        },
      });
      expect(result['1']?.config?.featureFlags).toEqual({});
    });

    it('throws when a known flag has a non-boolean value', () => {
      expect(() =>
        parseManifest({
          '1': {
            ...validEntry,
            config: { featureFlags: { ledgerLiveL2: 'yes' } },
          },
        }),
      ).toThrow();
    });

    it('defaults to empty object when omitted', () => {
      const result = parseManifest({
        '1': { ...validEntry, config: {} },
      });
      expect(result['1']?.config?.featureFlags).toEqual({});
    });
  });

  it('ignores the removed pages section', () => {
    const result = parseManifest({
      '1': {
        ...validEntry,
        config: { pages: { '/earn': { shouldDisable: true } } },
      },
    });
    expect(result['1']?.config).not.toHaveProperty('pages');
    expect(result['1']?.config.products.earn.disabled).toBe(false);
  });

  describe('config.api', () => {
    it('accepts api.validation.version', () => {
      const result = parseManifest({
        '1': {
          ...validEntry,
          config: { api: { validation: { version: '2.0' } } },
        },
      });
      expect(result['1']?.config?.api?.validation?.version).toBe('2.0');
    });

    it('defaults to empty object when omitted', () => {
      const result = parseManifest({ '1': validEntry });
      expect(result['1']?.config?.api).toEqual({});
    });
  });

  describe('geo', () => {
    const parseGeo = (geo: unknown) =>
      parseManifest({ '1': { ...validEntry, config: { geo } } })['1']?.config
        .geo;

    it('defaults to an empty country list when omitted', () => {
      const result = parseManifest({ '1': validEntry });
      expect(result['1']?.config.geo).toEqual({ limited: [] });
    });

    it('uppercases and trims country codes', () => {
      expect(parseGeo({ limited: ['us', ' de '] })).toEqual({
        limited: ['US', 'DE'],
      });
    });

    it('deduplicates country codes after normalization', () => {
      expect(parseGeo({ limited: ['US', 'us'] })).toEqual({
        limited: ['US'],
      });
    });

    it('drops entries that are not alpha-2 codes instead of failing', () => {
      expect(parseGeo({ limited: ['US', 'USA', '', 42, null] })).toEqual({
        limited: ['US'],
      });
    });
  });

  describe('forward compatibility', () => {
    it('ignores unknown keys on config object without throwing', () => {
      expect(() =>
        parseManifest({
          '1': {
            ...validEntry,
            config: {
              unknownFutureField: true,
              enabledWithdrawalDexes: ['paraswap'],
            },
          },
        }),
      ).not.toThrow();
    });

    it('ignores unknown keys on manifest entry without throwing', () => {
      expect(() =>
        parseManifest({
          '1': { ...validEntry, unknownEntryField: 'value' },
        }),
      ).not.toThrow();
    });
  });
});

describe('baseConfig.products.stake.staking.l2', () => {
  const BASE = 8453;
  const LINEA = 59144;

  const parseL2Stake = (l2?: unknown) =>
    ManifestSchema.parse({
      baseConfig: { products: { stake: { staking: { l2 } } } },
    }).baseConfig.products.stake.staking.l2;

  it('applies defaults to every chain when omitted', () => {
    const result = parseL2Stake(undefined);
    expect(result.common).toEqual({ enabled: true, liquidityTarget: 25 });
    expect(result.perChain[BASE]).toEqual({
      enabled: true,
      liquidityTarget: 25,
    });
  });

  it('fills chains without an entry from common', () => {
    const result = parseL2Stake({
      common: { enabled: false, liquidityTarget: 40 },
      perChain: {},
    });
    expect(result.perChain[BASE]).toEqual({
      enabled: false,
      liquidityTarget: 40,
    });
    expect(result.perChain[LINEA]).toEqual({
      enabled: false,
      liquidityTarget: 40,
    });
  });

  it('keeps the common disable switch for a chain that only overrides liquidity', () => {
    const result = parseL2Stake({
      common: { enabled: false },
      perChain: { [BASE]: { liquidityTarget: 10 } },
    });
    expect(result.perChain[BASE]).toEqual({
      enabled: false,
      liquidityTarget: 10,
    });
    expect(result.perChain[LINEA]).toEqual({
      enabled: false,
      liquidityTarget: 25,
    });
  });

  it('keeps the common liquidity target for a chain that only overrides enabled', () => {
    const result = parseL2Stake({
      common: { liquidityTarget: 40 },
      perChain: { [BASE]: { enabled: false } },
    });
    expect(result.perChain[BASE]).toEqual({
      enabled: false,
      liquidityTarget: 40,
    });
  });

  it('lets an explicit per-chain value override common', () => {
    const result = parseL2Stake({
      common: { enabled: false, liquidityTarget: 40 },
      perChain: { [BASE]: { enabled: true, liquidityTarget: 5 } },
    });
    expect(result.perChain[BASE]).toEqual({
      enabled: true,
      liquidityTarget: 5,
    });
  });

  it('does not let an undefined per-chain value override common', () => {
    const result = parseL2Stake({
      common: { enabled: false },
      perChain: { [BASE]: { enabled: undefined, liquidityTarget: 10 } },
    });
    expect(result.perChain[BASE]).toEqual({
      enabled: false,
      liquidityTarget: 10,
    });
  });

  it('accepts common alone: the natural shape of an incident toggle', () => {
    const result = parseL2Stake({ common: { enabled: false } });
    expect(result.perChain[BASE]).toEqual({
      enabled: false,
      liquidityTarget: 25,
    });
    expect(result.perChain[LINEA]).toEqual({
      enabled: false,
      liquidityTarget: 25,
    });
  });

  it('accepts perChain alone and keeps the other chains at the defaults', () => {
    const result = parseL2Stake({ perChain: { [BASE]: { enabled: false } } });
    expect(result.perChain[BASE]).toEqual({
      enabled: false,
      liquidityTarget: 25,
    });
    expect(result.perChain[LINEA]).toEqual({
      enabled: true,
      liquidityTarget: 25,
    });
  });

  it('treats an empty or non-object section like an omitted one', () => {
    expect(parseL2Stake({})).toEqual(parseL2Stake(undefined));
    expect(parseL2Stake('off')).toEqual(parseL2Stake(undefined));
    expect(parseL2Stake(null)).toEqual(parseL2Stake(undefined));
  });

  it('fails closed on a malformed kill switch instead of rejecting the manifest', () => {
    const perChain = parseL2Stake({
      perChain: { [BASE]: { enabled: 'yes' } },
    });
    expect(perChain.perChain[BASE].enabled).toBe(false);
    expect(perChain.perChain[LINEA].enabled).toBe(true);

    const common = parseL2Stake({ common: { enabled: 'false' } });
    expect(common.perChain[BASE].enabled).toBe(false);
  });

  it('falls through to common on a malformed liquidity target', () => {
    const result = parseL2Stake({
      common: { liquidityTarget: 40 },
      perChain: {
        [BASE]: { liquidityTarget: -1 },
        [LINEA]: { liquidityTarget: '10' },
      },
    });
    expect(result.perChain[BASE].liquidityTarget).toBe(40);
    expect(result.perChain[LINEA].liquidityTarget).toBe(40);
    expect(parseL2Stake({ common: { liquidityTarget: 2.5 } }).common).toEqual({
      enabled: true,
      liquidityTarget: 25,
    });
  });

  it('drops chain keys that are not a positive integer or not a known chain', () => {
    const result = parseL2Stake({
      perChain: {
        base: { enabled: false },
        '0': { enabled: false },
        '8453 ': { enabled: false },
        '137': { enabled: false },
        [BASE]: null,
      },
    });
    expect(result.perChain[BASE].enabled).toBe(true);
    expect(Object.keys(result.perChain)).not.toContain('137');
  });

  it('is carried into every network entry', () => {
    const manifest = ManifestSchema.parse({
      baseConfig: {
        products: {
          stake: { staking: { l2: { common: { enabled: false } } } },
        },
      },
      '1': { leastSafeVersion: '1.0.0' },
    });
    expect(
      manifest['1']?.config.products.stake.staking.l2.perChain[BASE].enabled,
    ).toBe(false);
  });
});

describe('baseConfig.products', () => {
  const parseProducts = (products?: unknown) =>
    ManifestSchema.parse({ baseConfig: { products } }).baseConfig.products;

  it('has one entry per `?product=` name', () => {
    expect(Object.keys(parseProducts(undefined))).toEqual([...PRODUCTS]);
  });

  it('keeps every stake part on when omitted', () => {
    const { stake, earn, swap } = parseProducts(undefined);
    expect(stake.disabled).toBe(false);
    for (const part of [
      'staking',
      'wrap',
      'withdrawals',
      'claim',
      'rewards',
    ] as const) {
      expect(stake[part].disabled).toBe(false);
      expect(stake[part].disabledReason).toBeUndefined();
    }
    expect(stake.withdrawals.forceAllowance).toBe(false);
    expect(earn.disabled).toBe(false);
    expect(swap).toEqual({ disabled: false, perChain: {} });
  });

  it('switches the product and its parts off, with a reason', () => {
    const { stake } = parseProducts({
      stake: {
        disabled: true,
        wrap: { disabled: true, disabledReason: 'Upgrade in progress' },
        withdrawals: { forceAllowance: true },
      },
    });
    expect(stake.disabled).toBe(true);
    expect(stake.wrap).toEqual({
      disabled: true,
      disabledReason: 'Upgrade in progress',
    });
    expect(stake.withdrawals.forceAllowance).toBe(true);
    expect(stake.claim.disabled).toBe(false);
  });

  it('keeps a malformed switch on instead of failing the manifest', () => {
    const { stake } = parseProducts({
      stake: {
        disabled: 'yes',
        wrap: { disabled: 1, disabledReason: 'x'.repeat(251) },
        claim: 'off',
        withdrawals: { forceAllowance: 'true' },
      },
    });
    expect(stake.disabled).toBe(false);
    expect(stake.wrap).toEqual({ disabled: false });
    expect(stake.claim.disabled).toBe(false);
    expect(stake.withdrawals.forceAllowance).toBe(false);
  });

  it('merges a network override into the base switches', () => {
    const manifest = ManifestSchema.parse({
      baseConfig: {
        products: {
          stake: {
            withdrawals: { dex: { integration: 'cowswap', enabled: true } },
          },
        },
      },
      '1': {
        leastSafeVersion: '1.0.0',
        config: {
          products: {
            stake: { withdrawals: { disabled: true, dex: { enabled: false } } },
          },
        },
      },
    });
    const withdrawals = manifest['1']?.config.products.stake.withdrawals;
    expect(withdrawals?.disabled).toBe(true);
    expect(withdrawals?.dex).toEqual({
      integration: 'cowswap',
      enabled: false,
    });
  });
});

describe('baseConfig.products.swap', () => {
  const BASE = 8453;
  const ARBITRUM = 42161;

  const parseSwap = (swap?: unknown) =>
    ManifestSchema.parse({ baseConfig: { products: { swap } } }).baseConfig
      .products.swap;

  it('is on, with no per-chain switches, when omitted', () => {
    expect(parseSwap(undefined)).toEqual({ disabled: false, perChain: {} });
  });

  it('switches the product off; a malformed switch stays on', () => {
    expect(parseSwap({ disabled: true }).disabled).toBe(true);
    expect(parseSwap({ disabled: 'yes' }).disabled).toBe(false);
  });

  it('keeps boolean `enabled` per chain', () => {
    const result = parseSwap({
      perChain: { [BASE]: { enabled: false }, [ARBITRUM]: { enabled: true } },
    });
    expect(result.perChain[BASE]).toEqual({ enabled: false });
    expect(result.perChain[ARBITRUM]).toEqual({ enabled: true });
  });

  it('drops invalid keys and entries instead of failing', () => {
    const result = parseSwap({
      perChain: {
        base: { enabled: false },
        '0': { enabled: false },
        [BASE]: { enabled: 'no' },
        [ARBITRUM]: null,
      },
    });
    expect(result).toEqual({ disabled: false, perChain: {} });
    expect(parseSwap('broken')).toEqual({ disabled: false, perChain: {} });
  });

  it('lets a network entry override baseConfig', () => {
    const manifest = ManifestSchema.parse({
      baseConfig: {
        products: { swap: { perChain: { [BASE]: { enabled: true } } } },
      },
      '1': {
        leastSafeVersion: '1.0.0',
        config: {
          products: { swap: { perChain: { [BASE]: { enabled: false } } } },
        },
      },
    });
    expect(manifest['1']?.config.products.swap.perChain[BASE]?.enabled).toBe(
      false,
    );
  });
});

describe('baseConfig.products.portfolio', () => {
  const parsePortfolio = (portfolio?: unknown) =>
    ManifestSchema.parse({ baseConfig: { products: { portfolio } } }).baseConfig
      .products.portfolio;

  it('is on when omitted or malformed', () => {
    expect(parsePortfolio(undefined)).toEqual({ disabled: false });
    expect(parsePortfolio({ disabled: 'yes' })).toEqual({ disabled: false });
  });

  it('switches off', () => {
    expect(parsePortfolio({ disabled: true })).toEqual({ disabled: true });
  });
});

describe('baseConfig.products.lend', () => {
  const parseLend = (lend?: unknown) =>
    ManifestSchema.parse({ baseConfig: { products: { lend } } }).baseConfig
      .products.lend;

  it('is off when omitted or malformed', () => {
    expect(parseLend(undefined)).toEqual({ disabled: true, showNew: false });
    expect(parseLend('lend')).toEqual({ disabled: true, showNew: false });
    expect(parseLend({ disabled: 'no', showNew: 'yes' })).toEqual({
      disabled: true,
      showNew: false,
    });
  });

  it('switches on with the New badge', () => {
    expect(parseLend({ disabled: false, showNew: true })).toEqual({
      disabled: false,
      showNew: true,
    });
  });

  it('drops extra keys', () => {
    expect(parseLend({ disabled: false, url: 'https://evil.example' })).toEqual(
      { disabled: false, showNew: false },
    );
  });
});

describe('Lend internal policy', () => {
  const internal = {
    version: 1,
    disabled: false,
    hideCatalog: true,
    pauseNewRisk: true,
    disabledMarkets: ['eth'],
    disabledActions: ['borrow'],
  };
  const promo = { disabled: false, showNew: true };

  it('validates the final policy after network overrides', () => {
    const parsed = parseManifest({
      baseConfig: { products: { lend: { ...promo, internal } } },
      '1': {
        ...validEntry,
        config: { products: { lend: { internal: { disabled: true } } } },
      },
    });
    expect(parsed.baseConfig.products.lend.internal).toEqual(internal);
    expect(parsed['1']?.config.products.lend.internal).toEqual({
      ...internal,
      disabled: true,
    });
  });

  it.each([
    null,
    { version: 1 },
    { ...internal, version: 2 },
    { ...internal, disabled: 'false' },
    { ...internal, disabledMarkets: ['usdc-jaaa'] },
    { ...internal, disabledActions: ['borrow', 'refund'] },
    { ...internal, url: 'https://example.org' },
    { ...internal, html: '<b>test</b>' },
    { ...internal, rpc: 'https://example.org' },
    { ...internal, abi: [] },
  ])(
    'rejects invalid policies without breaking other settings (%j)',
    (invalid) => {
      const parsed = parseManifest({
        baseConfig: { products: { lend: { ...promo, internal: invalid } } },
      });
      expect(parsed.baseConfig.products.lend).toEqual(promo);
      expect(parsed.baseConfig.products.lend.internal).toBeUndefined();
    },
  );
});
