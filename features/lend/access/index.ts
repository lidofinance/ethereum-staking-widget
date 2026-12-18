import type { Address } from 'viem';

import type { LendProductConfig } from 'config/external-config/types';

import { isPublishedLendPage } from '../routing';
import type { LendMarketId, LendPageId } from '../routing/pages';
import { requiresRegionCheck, type LendAction } from './policy';

type ProductContext = {
  hasFetchedManifest: boolean;
  ipfsMode: boolean;
  isLedgerLive: boolean;
  enabledByUrl: boolean;
};

export const getEffectiveLendProduct = (
  product: LendProductConfig,
  context: ProductContext,
): LendProductConfig => {
  if (!product.internal) return product;
  const allowInternalPolicy =
    context.hasFetchedManifest &&
    !context.ipfsMode &&
    !context.isLedgerLive &&
    context.enabledByUrl &&
    !product.disabled;
  return allowInternalPolicy ? product : { ...product, internal: undefined };
};

export const canViewLendPage = (
  { disabled, internal }: LendProductConfig,
  page: LendPageId = 'catalog',
): boolean => {
  if (disabled || !internal || internal.disabled) return false;
  if (!isPublishedLendPage(page)) return false;
  if (page === 'catalog') return !internal.hideCatalog;
  return !internal.disabledMarkets.includes(page);
};

export const canViewLendCatalog = (product: LendProductConfig) =>
  canViewLendPage(product, 'catalog');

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
  account?: Address;
  screenedAccount: Address | null;
  verifiedMarket: string | undefined;
  verifiedRegion: boolean;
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
    context.verifiedMarket === marketId &&
    context.walletReady &&
    !!context.account &&
    context.account === context.screenedAccount &&
    (!requiresRegionCheck(marketId) || context.verifiedRegion) &&
    context.contractAllowed
  );
};
