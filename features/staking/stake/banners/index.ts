// Stake banners, by where they go. Each decides by itself whether it shows;
// a router gives its one slot to the first of its banners that shows.
// The promos have a manifest switch (`products.stake.banners`), the
// governance warning has none.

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
// desktop page corner; under the staking card on a phone
export { ExploreEarnBanner } from './explore-earn';
