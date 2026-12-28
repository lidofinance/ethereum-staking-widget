import manifest from 'REMOTE_CONFIG_MANIFEST.json';

/**
 * App versions released before `products` read the same file from GitHub and
 * only know the flat keys. Without them those versions show no Earn vaults.
 * The switches that turn a product or its actions off must match in both
 * shapes; banners and promos may differ between versions.
 */

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// network entries override baseConfig the way ManifestSchema merges them
const merge = (base: unknown, override: unknown): unknown => {
  if (override === undefined) return base;
  if (!isObject(base) || !isObject(override)) return override;
  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(override)])].map(
      (key) => [key, merge(base[key], override[key])],
    ),
  );
};

const read = (config: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>(
    (value, key) => (isObject(value) ? value[key] : undefined),
    config,
  );

const { baseConfig, ...networks } = manifest;
const configs: [string, unknown][] = [
  ['baseConfig', baseConfig],
  ...Object.entries(networks).map(([key, entry]): [string, unknown] => [
    key,
    merge(baseConfig, entry.config),
  ]),
];

const PAGE_SWITCHES: [string, string[]][] = [
  ['/wrap', ['stake', 'wrap']],
  ['/withdrawals', ['stake', 'withdrawals']],
  ['/rewards', ['stake', 'rewards']],
  ['/earn', ['earn']],
  ['/swap', ['swap']],
];

describe.each(configs)('flat manifest keys of %s', (_key, config) => {
  it('list the same Earn vaults', () => {
    expect(read(config, 'earnVaults')).toEqual(
      read(config, 'products', 'earn', 'vaults'),
    );
    expect(read(config, 'earnAllocation')).toEqual(
      read(config, 'products', 'earn', 'allocation'),
    );
  });

  it('have the same L2 stake and withdrawal switches', () => {
    expect(read(config, 'l2Stake')).toEqual(
      read(config, 'products', 'stake', 'staking', 'l2'),
    );
    expect(read(config, 'withdrawalDex')).toEqual(
      read(config, 'products', 'stake', 'withdrawals', 'dex'),
    );
    expect(read(config, 'featureFlags', 'forceAllowance')).toBe(
      read(config, 'products', 'stake', 'withdrawals', 'forceAllowance'),
    );
  });

  it.each(PAGE_SWITCHES)('turn %s off together', (page, product) => {
    expect(read(config, 'pages', page, 'shouldDisable') ?? false).toBe(
      read(config, 'products', ...product, 'disabled') ?? false,
    );
  });
});
