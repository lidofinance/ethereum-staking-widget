import type { LendProductConfig } from 'config/external-config/types';
import { makeLendPolicy } from 'shared/test-utils/lend-policy';

import { canUseLendAction, canViewLendPage } from '..';

vi.mock('../../routing/pages', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../routing/pages')>()),
  PUBLISHED_LEND_PAGES: ['catalog', 'eth', 'usdc-dejaaa'],
}));

const internal = makeLendPolicy();
const product = { disabled: false, showNew: false, internal };
const rules = [
  { marketId: 'eth', action: 'borrow', allowWhilePaused: false },
  { marketId: 'eth', action: 'repay', allowWhilePaused: true },
] as const;
const account = '0x1000000000000000000000000000000000000000' as const;
const context = {
  manifestSource: 'file',
  manifestFresh: true,
  environmentAllowed: true,
  networkAllowed: true,
  walletReady: true,
  account,
  screenedAccount: account,
  verifiedMarket: 'eth',
  verifiedRegion: true,
  contractAllowed: true,
};

describe('Lend access', () => {
  it('cannot enable a known market absent from this build', () => {
    expect(canViewLendPage(product, 'usdc-dejtrsy')).toBe(false);
    expect(
      canUseLendAction(product, 'usdc-dejtrsy', 'repay', context, [
        { marketId: 'usdc-dejtrsy', action: 'repay', allowWhilePaused: true },
      ]),
    ).toBe(false);
  });

  it('does not turn promo visibility into page or transaction access', () => {
    const promo = { disabled: false, showNew: true };
    expect(canViewLendPage(promo)).toBe(false);
    expect(canViewLendPage(promo, 'eth')).toBe(false);
    expect(canUseLendAction(promo, 'eth', 'repay', context, rules)).toBe(false);
  });

  it.each([
    { ...product, disabled: true },
    { ...product, internal: { ...internal, disabled: true } },
  ])('stops pages and exits on a full shutdown', (off) => {
    expect(canViewLendPage(off)).toBe(false);
    expect(canViewLendPage(off, 'eth')).toBe(false);
    expect(canUseLendAction(off, 'eth', 'repay', context, rules)).toBe(false);
  });

  it('keeps positions and explicitly permitted exits accessible during a pause', () => {
    const paused = {
      ...product,
      internal: { ...internal, hideCatalog: true, pauseNewRisk: true },
    };
    expect(canViewLendPage(paused)).toBe(false);
    expect(canViewLendPage(paused, 'eth')).toBe(true);
    expect(canUseLendAction(paused, 'eth', 'borrow', context, rules)).toBe(
      false,
    );
    expect(canUseLendAction(paused, 'eth', 'repay', context, rules)).toBe(true);
  });

  it('can revoke a single market or action without removing other pages', () => {
    const partial: LendProductConfig = {
      ...product,
      internal: {
        ...internal,
        disabledMarkets: ['usdc-dejaaa'],
        disabledActions: ['repay'],
      },
    };
    expect(canViewLendPage(partial)).toBe(true);
    expect(canViewLendPage(partial, 'usdc-dejaaa')).toBe(false);
    expect(canViewLendPage(partial, 'eth')).toBe(true);
    expect(canUseLendAction(partial, 'eth', 'repay', context, rules)).toBe(
      false,
    );
    expect(canUseLendAction(partial, 'eth', 'borrow', context, rules)).toBe(
      true,
    );
  });

  it('keeps ETH available when a region recheck blocks USDC', () => {
    const usdcRule = [
      { marketId: 'usdc-dejaaa', action: 'repay', allowWhilePaused: true },
    ] as const;
    const usdc = { ...context, verifiedMarket: 'usdc-dejaaa' };
    const restricted = { ...usdc, verifiedRegion: false };
    expect(
      canUseLendAction(product, 'usdc-dejaaa', 'repay', usdc, usdcRule),
    ).toBe(true);
    expect(
      canUseLendAction(product, 'usdc-dejaaa', 'repay', restricted, usdcRule),
    ).toBe(false);
    expect(
      canUseLendAction(
        product,
        'eth',
        'repay',
        { ...context, verifiedRegion: false },
        rules,
      ),
    ).toBe(true);
  });

  it('requires a code rule specific to this market and action', () => {
    expect(canUseLendAction(product, 'eth', 'borrow', context)).toBe(false);
    expect(canUseLendAction(product, 'eth', 'supply', context, rules)).toBe(
      false,
    );
    expect(
      canUseLendAction(product, 'usdc-dejaaa', 'repay', context, rules),
    ).toBe(false);
  });

  it.each([
    { manifestSource: null },
    { manifestSource: 'last-known-good' },
    { manifestSource: 'local-fallback' },
    { manifestFresh: false },
    { environmentAllowed: false },
    { networkAllowed: false },
    { walletReady: false },
    { account: undefined },
    { account: '0x2000000000000000000000000000000000000000' as const },
    { screenedAccount: null },
    { verifiedMarket: undefined },
    { verifiedMarket: 'usdc-dejaaa' },
    { contractAllowed: false },
  ])('does not sign with a failed prerequisite %j', (failed) => {
    expect(
      canUseLendAction(
        product,
        'eth',
        'repay',
        { ...context, ...failed },
        rules,
      ),
    ).toBe(false);
  });
});
