import type { ManifestConfig } from 'config/external-config/types';

import { isPublishedLendPage } from '../routing';
import type { LendMarketId } from '../routing/markets';
import type { LendAction } from './policy';

export type LendProduct = ManifestConfig['products']['lend'];

export const canViewLendPage = (
  { disabled, internal }: LendProduct,
  marketId?: LendMarketId,
): boolean => {
  if (disabled || !internal || internal.disabled) return false;
  if (!isPublishedLendPage(marketId ?? 'catalog')) return false;
  if (marketId === undefined) return !internal.hideCatalog;
  return !internal.disabledMarkets.includes(marketId);
};

type ActionRule = {
  marketId: LendMarketId;
  action: LendAction;
  allowWhilePaused: boolean;
};

type ActionContext = {
  manifestSource: string | null;
  manifestFresh: boolean;
  environmentAllowed: boolean;
  networkAllowed: boolean;
  walletReady: boolean;
  regionAllowed: boolean;
  contractAllowed: boolean;
};

export const canUseLendAction = (
  product: LendProduct,
  marketId: LendMarketId,
  action: LendAction,
  context: ActionContext,
  rules: readonly ActionRule[] = [],
): boolean => {
  const { internal } = product;
  if (!internal || !canViewLendPage(product, marketId)) return false;
  const rule = rules.find(
    (item) => item.marketId === marketId && item.action === action,
  );
  return (
    !!rule &&
    (!internal.pauseNewRisk || rule.allowWhilePaused) &&
    !internal.disabledActions.includes(action) &&
    (context.manifestSource === 'file' ||
      context.manifestSource === 'remote') &&
    context.manifestFresh &&
    context.environmentAllowed &&
    context.networkAllowed &&
    context.walletReady &&
    context.regionAllowed &&
    context.contractAllowed
  );
};
