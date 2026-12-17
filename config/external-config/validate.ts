import { CHAINS, type CHAIN_ID } from 'config/chains';
import { z } from 'zod';
import { LendPolicySchema } from 'features/lend/access/policy';

import type { Product } from './product-names';

// keeps valid entries; a dropped entry can leave a page or chain enabled, so make it visible
const keepValidEntries = <V>(
  section: string,
  entries: [string, unknown][],
  isValid: (key: string, value: unknown) => value is V,
): [string, V][] =>
  entries.filter((entry): entry is [string, V] => {
    const [key, value] = entry;
    const valid = isValid(key, value);
    if (!valid) {
      console.warn(`[manifest] dropped invalid ${section} entry:`, key, value);
    }
    return valid;
  });

type UnknownRecord = Record<string, unknown>;

const isUnknownRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

///
/// Earn
///

export const EarnVaultNameSchema = z.enum([
  'ggv',
  'dvv',
  'strategy',
  'eth',
  'usd',
]);

const EarnVaultConfigApyTypeSchema = z.enum([
  'daily',
  'weekly',
  'weekly_moving_average',
]);

const EarnVaultConfigApySchema = z.object({
  type: EarnVaultConfigApyTypeSchema.optional().default('weekly'),
});

const EarnVaultConfigApyEntrySchema = z.preprocess((obj) => {
  if (EarnVaultConfigApySchema.safeParse(obj).success) {
    return obj;
  }
  return undefined;
}, EarnVaultConfigApySchema);

const MAX_REASON_TEXT_LENGTH = 250;

const EarnVaultConfigEntrySchema = z.object({
  name: EarnVaultNameSchema,
  apy: EarnVaultConfigApyEntrySchema.optional().default({
    type: 'weekly',
  }),
  // FLAGS
  deposit: z.boolean().optional().default(true),
  withdraw: z.boolean().optional().default(true),
  showNew: z.boolean().optional().default(false),
  deprecated: z.boolean().optional().default(false),
  disabled: z.boolean().optional().default(false),
  // Texts
  depositPauseReasonText: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
  withdrawPauseReasonText: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
  listWarningText: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
});

// Filter out unknown vaults and vaults with invalid schema
const EarnVaultListSchema = z.preprocess(
  (obj) => {
    if (Array.isArray(obj)) {
      return obj.filter(
        (entry) => EarnVaultConfigEntrySchema.safeParse(entry).success,
      );
    }
    return obj;
  },
  z
    .array(EarnVaultConfigEntrySchema)
    .refine(
      (items) => new Set(items.map((item) => item.name)).size === items.length,
      {
        error: 'All items in the array must have unique names',
      },
    ),
);

//
// Earn Info Banner
//

const EarnInfoBannerTextsSchema = z.object({
  title: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
  text: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
});

// A bad text drops both texts and hides the banner.
// The switch and the rest of the manifest stay valid.
const EarnInfoBannerSchema = z.preprocess(
  (value) => {
    const { enabled, ...texts } = isUnknownRecord(value) ? value : {};
    const isValid = EarnInfoBannerTextsSchema.safeParse(texts).success;
    return { enabled, ...(isValid && texts) };
  },
  EarnInfoBannerTextsSchema.extend({ enabled: z.boolean().catch(false) }),
);

//
// Earn allocation
//

const EarnAllocationLabelAllowListSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1)
      .regex(/^[^\s/]+$/u, 'Must contain a single label word'),
  )
  .transform((words) => [...new Set(words.map((word) => word.toLowerCase()))]);

const EarnAllocationHiddenIdsSchema = z
  .array(z.string().trim().min(1))
  .transform((ids) => [...new Set(ids)]);

const EarnAllocationSchema = z
  .object({
    labelAllowList: EarnAllocationLabelAllowListSchema.optional().default([]),
    hiddenIds: EarnAllocationHiddenIdsSchema.optional().default([]),
  })
  .optional()
  .default({ labelAllowList: [], hiddenIds: [] });

//
// Geo
//

// Visitors resolved to one of these countries get the limited experience.
// Codes are ISO 3166-1 alpha-2; unrecognised entries are dropped rather than
// failing the whole manifest, so a typo cannot take the config down.
const GeoCountryListSchema = z.preprocess(
  (value) =>
    Array.isArray(value)
      ? value.filter(
          (code) =>
            typeof code === 'string' && /^[A-Za-z]{2}$/.test(code.trim()),
        )
      : value,
  z
    .array(z.string())
    .transform((codes) => [
      ...new Set(codes.map((code) => code.trim().toUpperCase())),
    ]),
);

// missing geo → no restrictions (fail-open by design, see geo-handler)
const GeoSchema = z
  .object({
    limited: GeoCountryListSchema.optional().default([]),
  })
  .optional()
  .default({ limited: [] });

//
// Feature flags
//

const FeatureFlagsSchema = z
  .object({
    ledgerLiveL2: z.boolean(),
    holidayDecorEnabled: z.boolean(),
  })
  .partial();

//
// Withdrawal Dex
//

export const ManifestConfigWithdrawalDexIntegrations = {
  cowSwap: 'cowswap',
} as const;

export const ManifestConfigWithdrawalDexIntegrationsSchema = z.enum(
  Object.values(ManifestConfigWithdrawalDexIntegrations),
);

const DexWithdrawalIntegrationEntrySchema = z
  .preprocess(
    (obj) => {
      if (
        obj &&
        typeof obj === 'object' &&
        'integration' in obj &&
        ManifestConfigWithdrawalDexIntegrationsSchema.safeParse(obj.integration)
          .success
      ) {
        return obj;
      }
      // if we don't recognize the integration key, we disable it
      return {
        integration: 'cowswap' as const,
        enabled: false,
      };
    },
    z.object({
      integration: ManifestConfigWithdrawalDexIntegrationsSchema,
      // on unless the manifest turns it off
      enabled: z.boolean().optional().default(true),
    }),
  )
  .optional()
  .default({
    integration: 'cowswap',
    enabled: true,
  });

//
// Api
//

const ApiSchema = z
  .object({
    validation: z
      .object({
        version: z.string(),
      })
      .partial(),
  })
  .partial();

//
// L2 Stake
//

// Default liquidity target for L2 stake in ETH that the pool aims to maintain
const DEFAULT_L2_STAKE_LIQUIDITY_TARGET_ETH = 25;

const L2StakeConfigurationSchema = z.object({
  enabled: z.boolean().optional().default(true),
  // Target wsteth liquidity for L2 stake in integer ETH
  liquidityTarget: z
    .number()
    .int()
    .min(0)
    .optional()
    .default(DEFAULT_L2_STAKE_LIQUIDITY_TARGET_ETH),
  disableReason: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
});

// Per-chain entries carry only the keys the manifest sets: an omitted key must
// fall through to `common` (e.g. a common `enabled: false`), not to a default
const L2StakePerChainConfigurationSchema = z.object({
  enabled: z.boolean().optional(),
  liquidityTarget: z.number().int().min(0).optional(),
  disableReason: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
});

const sanitizeL2StakeEntry = (entry: unknown) => {
  if (!isUnknownRecord(entry)) return {};
  const { enabled, liquidityTarget } = entry;
  return {
    ...(enabled !== undefined && { enabled: enabled === true }),
    ...(typeof liquidityTarget === 'number' &&
      Number.isInteger(liquidityTarget) &&
      liquidityTarget >= 0 && { liquidityTarget }),
    ...(typeof entry.disableReason === 'string' &&
      entry.disableReason.length > 0 && { disableReason: entry.disableReason }),
  };
};

const L2StakeSchema = z.preprocess(
  (value) => {
    const section = isUnknownRecord(value) ? value : {};
    const perChain = isUnknownRecord(section.perChain) ? section.perChain : {};
    return {
      common: sanitizeL2StakeEntry(section.common),
      perChain: Object.fromEntries(
        Object.entries(perChain)
          .filter(([key]) => /^[1-9]\d*$/.test(key))
          .map(([key, entry]) => [key, sanitizeL2StakeEntry(entry)]),
      ),
    };
  },
  z.object({
    common: L2StakeConfigurationSchema,
    perChain: z.record(
      z
        .string()
        .transform((v) => Number(v))
        .pipe(z.number().min(1)),
      L2StakePerChainConfigurationSchema,
    ),
  }),
);

const definedEntries = <T extends object>(overrides: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(overrides).filter(([, value]) => value !== undefined),
  ) as Partial<T>;

// Populate all chains with common config
const L2StakeTransformSchema = L2StakeSchema.transform((data) => {
  return {
    common: data.common,
    perChain: Object.fromEntries(
      Object.values(CHAINS)
        .filter((chain) => typeof chain === 'number')
        .map((chainId) => [
          chainId,
          {
            ...data.common,
            ...definedEntries(data.perChain[chainId] ?? {}),
          },
        ]),
    ) as Record<CHAIN_ID, z.infer<typeof L2StakeConfigurationSchema>>,
  };
});

//
// Swap
//

// Swap: the product's switch and a per-chain one; a chain can only be turned
// off, the chain list is in code
const SwapProductSchema = z.preprocess(
  (value) => {
    const section = isUnknownRecord(value) ? value : {};
    const perChain = isUnknownRecord(section.perChain) ? section.perChain : {};
    return {
      disabled: section.disabled === true,
      perChain: Object.fromEntries(
        keepValidEntries(
          'swap',
          Object.entries(perChain),
          (key, entry): entry is { enabled: boolean } =>
            /^[1-9]\d*$/.test(key) &&
            isUnknownRecord(entry) &&
            typeof entry.enabled === 'boolean',
        ).map(([key, entry]) => [key, { enabled: entry.enabled }]),
      ),
    };
  },
  z.object({
    disabled: z.boolean(),
    perChain: z.record(
      z
        .string()
        .transform((v) => Number(v))
        .pipe(z.number().min(1)),
      z.object({ enabled: z.boolean() }),
    ),
  }),
);

//
// Wallets
//

const WalletsConfigSchema = z
  .object({
    disabled: z.array(z.string()).optional().default([]),
  })
  .optional()
  .default({
    disabled: [],
  });

//
// Features
//

// A product's feature (`stake`, named as in `?product=`) is in the app's routing or not at all; its
// parts stay as pages and only lose their action when `disabled`. A malformed
// switch stays on, so a typo cannot take a feature down
const sanitizeFeatureSwitch = (entry: UnknownRecord) => ({
  disabled: entry.disabled === true,
  ...(typeof entry.disabledReason === 'string' &&
    entry.disabledReason.length > 0 &&
    entry.disabledReason.length <= MAX_REASON_TEXT_LENGTH && {
      disabledReason: entry.disabledReason,
    }),
});

/** a feature part's switch, with its own settings in `shape` */
const featurePartSchema = <T extends z.ZodRawShape>(shape: T) =>
  z.preprocess(
    (value) => {
      const entry = isUnknownRecord(value) ? value : {};
      // the part's own settings as they are; the switch only as sanitized
      const { disabled: _, disabledReason: __, ...settings } = entry;
      return { ...settings, ...sanitizeFeatureSwitch(entry) };
    },
    z.object({
      disabled: z.boolean(),
      /** shown instead of the default "unavailable" text */
      disabledReason: z.string().optional(),
      ...shape,
    }),
  );

// a banner's or a block's switch; a malformed one keeps its default
const enabledSwitchSchema = (enabledByDefault: boolean) =>
  z.preprocess(
    (value) => (isUnknownRecord(value) ? value : {}),
    z.object({ enabled: z.boolean().catch(enabledByDefault) }),
  );

// the stake pages' promo switches
const StakeBannersSchema = z.preprocess(
  (value) => (isUnknownRecord(value) ? value : {}),
  z.object({
    amountBanner: enabledSwitchSchema(false),
    swapBanner: enabledSwitchSchema(true),
    earnUpToBanner: enabledSwitchSchema(false),
    exploreEarnBanner: enabledSwitchSchema(true),
  }),
);

const StakeProductSchema = z.preprocess(
  (value) => (isUnknownRecord(value) ? value : {}),
  z.object({
    disabled: z.boolean().catch(false),
    staking: featurePartSchema({ l2: L2StakeTransformSchema }),
    wrap: featurePartSchema({}),
    withdrawals: featurePartSchema({
      dex: DexWithdrawalIntegrationEntrySchema,
      // skip permits: approve first
      forceAllowance: z.boolean().catch(false),
    }),
    claim: featurePartSchema({}),
    rewards: featurePartSchema({}),
    banners: StakeBannersSchema,
  }),
);

// the Earn pages' banners
const EarnBannersSchema = z.preprocess(
  (value) => (isUnknownRecord(value) ? value : {}),
  z.object({
    infoBanner: EarnInfoBannerSchema,
  }),
);

const EarnProductSchema = z.preprocess(
  (value) => (isUnknownRecord(value) ? value : {}),
  z.object({
    disabled: z.boolean().catch(false),
    vaults: EarnVaultListSchema.optional().default([]),
    allocation: EarnAllocationSchema,
    // the vault suggestions on the vault list
    smartSuggest: enabledSwitchSchema(false),
    banners: EarnBannersSchema,
  }),
);

// a root feature with nothing but its switch
const SwitchOnlyProductSchema = z.preprocess(
  (value) => (isUnknownRecord(value) ? value : {}),
  z.object({ disabled: z.boolean().catch(false) }),
);

// A malformed internal policy must not affect the external link or other products.
const LendProductSchema = z.preprocess(
  (value) => (isUnknownRecord(value) ? value : {}),
  z.object({
    disabled: z.boolean().catch(true),
    showNew: z.boolean().catch(false),
    internal: LendPolicySchema.optional().catch(undefined),
  }),
);

// one entry per `?product=` name: a product added there fails to compile
// until it has its entry here, and the other way round
const PRODUCT_SCHEMAS = {
  stake: StakeProductSchema,
  earn: EarnProductSchema,
  swap: SwapProductSchema,
  portfolio: SwitchOnlyProductSchema,
  lend: LendProductSchema,
} satisfies Record<Product, z.ZodType>;

const ProductsSchema = z.preprocess(
  (value) => (isUnknownRecord(value) ? value : {}),
  z.object(PRODUCT_SCHEMAS),
);

//
// Manifest Config
//

const ManifestConfigSchema = z.object({
  products: ProductsSchema,
  featureFlags: FeatureFlagsSchema.optional().default({}),
  geo: GeoSchema,
  wallets: WalletsConfigSchema,
  api: ApiSchema.optional().default({}),
});

const MANIFEST_CONFIG_DEFAULT = ManifestConfigSchema.parse({});

//
// Manifest Entry
//

// Exported for the QA debug drawer manifest mock (config/external-config/qa-mock.ts)
export const ManifestEntrySchema = z.object({
  cid: z.string().optional(),
  ens: z.string().optional(),
  leastSafeVersion: z.string(),
  config: ManifestConfigSchema.optional().default(MANIFEST_CONFIG_DEFAULT),
});

//
// Manifest
//

const ManifestKeySchema = z
  .string()
  .regex(
    /^[1-9]\d*(?:-.+)?$/,
    "Must be a chain id or chain id with suffix (e.g. '1', '1-staging')",
  );

// Objects are merged recursively, while arrays and primitive values from the
// network config replace their baseConfig counterparts. Object.fromEntries is
// used instead of property assignment so special keys cannot mutate a
// prototype while processing an untrusted remote manifest.
const mergeConfigValues = (base: unknown, override: unknown): unknown => {
  if (!isUnknownRecord(base) || !isUnknownRecord(override)) return override;

  const keys = new Set([...Object.keys(base), ...Object.keys(override)]);

  return Object.fromEntries(
    [...keys].map((key) => {
      if (!Object.hasOwn(override, key)) return [key, base[key]];
      if (!Object.hasOwn(base, key)) return [key, override[key]];

      return [key, mergeConfigValues(base[key], override[key])];
    }),
  );
};

// A manifest contains one base config and any number of network entries whose
// config objects override it. ManifestKey mirrors the runtime key convention.
export type ManifestKey = `${number}` | `${number}-${string}`;
export type ManifestShape = Partial<
  Record<ManifestKey, z.infer<typeof ManifestEntrySchema>>
> & {
  baseConfig: z.infer<typeof ManifestConfigSchema>;
};

// Validation happens in two stages:
// 1. Keep baseConfig and valid chain keys, then merge baseConfig into every
//    chain config. Unknown top-level keys are ignored so older app versions can still parse
//    manifests extended with new top-level fields.
// 2. Validate baseConfig and each final chain config after merging.
//    Chain overrides may specify only changed fields, but the merged result
//    must still satisfy the complete config schema.
export const ManifestSchema = z.preprocess(
  (obj) => {
    if (isUnknownRecord(obj)) {
      const baseConfig = obj.baseConfig;

      return Object.fromEntries(
        Object.entries(obj)
          .filter(
            ([key]) =>
              key === 'baseConfig' || ManifestKeySchema.safeParse(key).success,
          )
          .map(([key, value]) => {
            if (key === 'baseConfig' || !isUnknownRecord(value)) {
              return [key, value];
            }

            return [
              key,
              {
                ...value,
                config: mergeConfigValues(
                  baseConfig,
                  Object.hasOwn(value, 'config') ? value.config : {},
                ),
              },
            ];
          }),
      );
    }
    return obj;
  },
  z.object({ baseConfig: ManifestConfigSchema }).catchall(ManifestEntrySchema),
) as z.ZodType<ManifestShape>;
