import type { LendProductConfig } from 'config/external-config/types';
import type { LendMarketId, LendPageId } from 'shared/lend-pages';

import { isPublishedLendPage } from '../routing';
import type { LendAction } from './policy';

export const canViewLendPage = (
  { disabled, internal }: LendProductConfig,
  page: LendPageId = 'catalog',
): boolean => {
  if (disabled || !internal || internal.disabled) return false;
  if (!isPublishedLendPage(page)) return false;
  if (page === 'catalog') return !internal.hideCatalog;
  return !internal.disabledMarkets.includes(page);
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
  product: LendProductConfig,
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
