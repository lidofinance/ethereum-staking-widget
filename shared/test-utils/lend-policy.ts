import type { LendProductConfig } from 'config/external-config/types';

export const makeLendPolicy = (): NonNullable<
  LendProductConfig['internal']
> => ({
  version: 1,
  disabled: false,
  hideCatalog: false,
  pauseNewRisk: false,
  disabledMarkets: [],
  disabledActions: [],
});
