import { useConfig } from 'config';
import type { StakeBannersConfig } from 'config/external-config';

/** a promo banner the manifest can switch off */
export type StakeBannerKey = keyof StakeBannersConfig;

export const useBannerEnabled = (key: StakeBannerKey) =>
  useConfig().externalConfig.products.stake.banners[key].enabled;
