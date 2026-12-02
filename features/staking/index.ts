export { LegacyStakingRoute, StakingRoute } from './staking-route';
// what the root page needs of the routing; the rest stays inside
export {
  LEGACY_SEGMENTS,
  STAKE_PAGES,
  STAKE_PATH,
  STAKE_PATHS,
  parseStakeSegments,
  resolveLegacyRoute,
  toStakeSegments,
  type StakePath,
} from './routing';
