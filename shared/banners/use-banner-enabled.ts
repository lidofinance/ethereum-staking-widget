import { useConfig } from 'config';
import type { ManifestConfig } from 'config/external-config';

type ProductsConfig = ManifestConfig['products'];

/** a product with banner switches in `products.<product>.banners` */
type ProductWithBanners = {
  [P in keyof ProductsConfig]: ProductsConfig[P] extends { banners: object }
    ? P
    : never;
}[keyof ProductsConfig];

/** a banner the manifest can switch off: its product and its key */
export type BannerSwitch = {
  [P in ProductWithBanners]: {
    product: P;
    banner: keyof ProductsConfig[P]['banners'];
  };
}[ProductWithBanners];

type BannerSwitches = Record<string, { enabled: boolean }>;

/** `null`: a banner without a switch, always on */
export const useBannerEnabled = (bannerSwitch: BannerSwitch | null) => {
  const { products } = useConfig().externalConfig;
  if (bannerSwitch === null) return true;
  const banners: BannerSwitches = products[bannerSwitch.product].banners;
  return banners[bannerSwitch.banner].enabled;
};
