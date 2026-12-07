import { useConfig } from 'config';
import type { StakeBannersConfig } from 'config/external-config';

/** a promo banner the manifest can switch off */
export type StakeBannerKey = keyof StakeBannersConfig;

/** `null`: a banner without a switch, always on */
export const useBannerEnabled = (key: StakeBannerKey | null) => {
  const { banners } = useConfig().externalConfig.products.stake;
  return key === null || banners[key].enabled;
};
