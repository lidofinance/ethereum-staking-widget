import type { LendProduct } from '..';

export const makeLendPolicy = (): NonNullable<LendProduct['internal']> => ({
  version: 1,
  disabled: false,
  hideCatalog: false,
  pauseNewRisk: false,
  disabledMarkets: [],
  disabledActions: [],
});
