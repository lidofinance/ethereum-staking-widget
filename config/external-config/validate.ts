import { CHAINS, type CHAIN_ID } from 'config/chains';
import { z } from 'zod';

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
        message: 'All items in the array must have unique names',
      },
    ),
);

//
// Earn Vault Banner
//

const EarnVaultsBannerSchema = z
  .object({
    showOnStakeForm: z.boolean().optional().default(false),
    showAfterStake: z.boolean().optional().default(false),
  })
  .optional()
  .default({
    showOnStakeForm: false,
    showAfterStake: false,
  });

//
// Earn Info Banner
//

const EarnInfoBannerConfigSchema = z.object({
  title: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
  text: z.string().max(MAX_REASON_TEXT_LENGTH).optional(),
});

// Replace an invalid section with an empty one.
// A bad text hides the banner, but the rest of the manifest stays valid.
const EarnInfoBannerSchema = z.preprocess(
  (obj) => (EarnInfoBannerConfigSchema.safeParse(obj).success ? obj : {}),
  EarnInfoBannerConfigSchema,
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
    dgBannerEnabled: z.boolean(),
    dgWarningState: z.boolean(),
    rewardsMaintenance: z.boolean(),
    holidayDecorEnabled: z.boolean(),
    forceAllowance: z.boolean(),
    amountBannerEnabled: z.boolean(),
    earnSmartSuggestEnabled: z.boolean(),
    earnInfoBannerEnabled: z.boolean(),
    ggvBulkWithdrawEnabled: z.boolean(),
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
      enabled: z.boolean().optional().default(false),
    }),
  )
  .optional()
  .default({
    integration: 'cowswap',
    enabled: false,
  });

//
// Pages
//

export const ManifestConfigPages = {
  Stake: '/',
  Wrap: '/wrap',
  Withdrawals: '/withdrawals',
  Rewards: '/rewards',
  Settings: '/settings',
  Earn: '/earn',
  Swap: '/swap',
} as const;

export const PageNameSchema = z.enum(Object.values(ManifestConfigPages));

const PageSchema = z.object({
  shouldDisable: z.boolean().optional().default(false),
  showNew: z.boolean().optional().default(false),
  sections: z.array(z.string()).optional().default([]),
});

const PagesEntrySchema = z
  .preprocess(
    (obj) => {
      if (typeof obj === 'object' && obj !== null) {
        return Object.fromEntries(
          keepValidEntries(
            'page',
            Object.entries(obj),
            (key, value): value is z.input<typeof PageSchema> =>
              PageNameSchema.safeParse(key).success &&
              PageSchema.safeParse(value).success,
          ),
        );
      }
      return obj;
    },
    z.partialRecord(PageNameSchema, PageSchema),
  )
  .refine((pages) => {
    const stakePage = pages['/'];
    if (stakePage) {
      return !stakePage.shouldDisable;
    }
    return true;
  }, 'Stake page cannot be disabled');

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
// MultiChain Banner
//

const MultiChainBannerSchema = z
  .array(z.number().min(1))
  .refine((chainIds) => new Set(chainIds).size === chainIds.length, {
    message: 'Chain IDs in multiChainBanner must be unique',
  });

type UnknownRecord = Record<string, unknown>;

const isUnknownRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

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

// Per-chain switch for the swap tab; it can only turn a chain off, the chain list is in code
const SwapSchema = z
  .preprocess(
    (value) => {
      const section = isUnknownRecord(value) ? value : {};
      const perChain = isUnknownRecord(section.perChain)
        ? section.perChain
        : {};
      return {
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
      perChain: z.record(
        z
          .string()
          .transform((v) => Number(v))
          .pipe(z.number().min(1)),
        z.object({ enabled: z.boolean() }),
      ),
    }),
  )
  .optional()
  .default({ perChain: {} });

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
// Lend link
//

const LendLinkConfigSchema = z.object({
  enabled: z.boolean().optional().default(false),
});

const LEND_LINK_DISABLED = { enabled: false };

// external link to Lido Lend in the header; a missing or invalid entry disables it
const LendLinkSchema = z
  .preprocess(
    (obj) =>
      LendLinkConfigSchema.safeParse(obj).success ? obj : LEND_LINK_DISABLED,
    LendLinkConfigSchema,
  )
  .optional()
  .default(LEND_LINK_DISABLED);

//
// Manifest Config
//

const ManifestConfigSchema = z.object({
  withdrawalDex: DexWithdrawalIntegrationEntrySchema,
  l2Stake: L2StakeTransformSchema,
  swap: SwapSchema,
  multiChainBanner: MultiChainBannerSchema.optional().default([]),
  featureFlags: FeatureFlagsSchema.optional().default({}),
  earnVaults: EarnVaultListSchema.optional().default([]),
  earnVaultsBanner: EarnVaultsBannerSchema,
  earnInfoBanner: EarnInfoBannerSchema,
  earnAllocation: EarnAllocationSchema,
  geo: GeoSchema,
  pages: PagesEntrySchema.optional().default({}),
  wallets: WalletsConfigSchema,
  lendLink: LendLinkSchema,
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
