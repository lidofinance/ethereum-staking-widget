import type { UseQueryResult } from '@tanstack/react-query';
import type { z } from 'zod';
import type {
  ManifestKey,
  ManifestSchema,
  ManifestConfigWithdrawalDexIntegrations,
} from './validate';

export type Manifest = z.infer<typeof ManifestSchema>;

export type ManifestEntry = NonNullable<Manifest[ManifestKey]>;

export type ManifestConfig = ManifestEntry['config'];

export type ManifestConfigVaultEntry =
  ManifestEntry['config']['earnVaults'][number];

export type ManifestConfigEarnVault = ManifestConfigVaultEntry['name'];

export type ManifestConfigVaultApyType =
  ManifestConfigVaultEntry['apy']['type'];

export type StakeProductConfig = ManifestConfig['products']['stake'];

/** a part of staking that `disabled` turns off on its own */
export type StakeFeaturePart = Exclude<
  keyof StakeProductConfig,
  'disabled' | 'banners'
>;

/** the stake pages' promo banner switches */
export type StakeBannersConfig = StakeProductConfig['banners'];

export type ManifestConfigDexIntegration =
  (typeof ManifestConfigWithdrawalDexIntegrations)[keyof typeof ManifestConfigWithdrawalDexIntegrations];

export type ExternalConfig = Omit<ManifestEntry, 'config'> &
  ManifestConfig & {
    fetchMeta: UseQueryResult<ManifestEntry>;
  };
