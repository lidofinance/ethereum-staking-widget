// Stake banners, by where they go. Each decides by itself whether it shows
// and declares its manifest switch (`products.stake.banners`), if any;
// a router gives its one slot to the first of its banners that shows.

// top of every stake page, above the stats
export { AmountBanner } from './amount';
// stake form, above the fees
export { DualGovernanceBanner } from './dual-governance';
// strip under the stake amount; gives way to the governance warning
export { SwapBanner } from './swap';
// stake success modal
export {
  AfterStakeBannerRouter,
  type AfterStakeBannerProps,
} from './after-stake-banner-router';
// desktop page corner; under the staking card with the mobile navigation
export { ExploreEarnBanner } from './explore-earn';
