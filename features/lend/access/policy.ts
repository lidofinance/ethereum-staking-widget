import { z } from 'zod';

import { LEND_MARKET_IDS } from '../routing/pages';

const LEND_ACTIONS = [
  'supply',
  'withdraw',
  'fallbackExit',
  'borrow',
  'repay',
  'supplyCollateral',
  'withdrawCollateral',
] as const;

export type LendAction = (typeof LEND_ACTIONS)[number];

export const LendPolicySchema = z.strictObject({
  version: z.literal(1),
  disabled: z.boolean(),
  hideCatalog: z.boolean(),
  pauseNewRisk: z.boolean(),
  disabledMarkets: z.array(z.enum(LEND_MARKET_IDS)),
  disabledActions: z.array(z.enum(LEND_ACTIONS)),
});

export const requiresRegionCheck = (marketId: string) => marketId !== 'eth';
