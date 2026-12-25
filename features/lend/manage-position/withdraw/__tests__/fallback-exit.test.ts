import { describe, expect, it } from 'vitest';

import { LEND_EXIT_CHANGED } from 'modules/lend';

import { LEND_MARKET_PAUSED } from '../../../consts';
import { CHECK_UNAVAILABLE } from '../../../utils/direct-call-check';
import {
  LIQUIDITY_CHANGED,
  checkFallbackExitAtSend,
  getDepositAfterFallbackExit,
  getFallbackExitMarketRefusal,
  getFallbackExitMinimums,
  getFallbackExitPreviewState,
  getFallbackExitRequest,
  hasFallbackExitMoved,
} from '../fallback-exit';
import { DEPOSIT_CHANGED } from '../withdraw-texts';

const ETHER = 10n ** 18n;

// 10 shares asked: 4 wETH from the liquidity, 6 wETH of debt for 5 wstETH
const exit = {
  shares: 10n * ETHER,
  sharesBurned: 10n * ETHER,
  loanAssets: 4n * ETHER,
  collateralSeized: 5n * ETHER,
  debtCanceled: 6n * ETHER,
};

describe('getFallbackExitRequest', () => {
  it('asks for the whole deposit by its shares', () => {
    expect(
      getFallbackExitRequest({ amount: 10n, isWholeDeposit: true }),
    ).toEqual({ kind: 'all' });
  });

  it('asks for a part of the deposit by its amount', () => {
    expect(
      getFallbackExitRequest({ amount: 9n, isWholeDeposit: false }),
    ).toEqual({ kind: 'assets', assets: 9n });
  });
});

describe('getFallbackExitMinimums', () => {
  it('is the value of both parts and the shares, less the tolerance', () => {
    expect(getFallbackExitMinimums(exit)).toEqual({
      // 10 wETH and 10 shares less 0.1%
      minExitAssets: (10n * ETHER * 9990n) / 10000n,
      minSharesBurned: (10n * ETHER * 9990n) / 10000n,
    });
  });

  it('is never zero', () => {
    expect(
      getFallbackExitMinimums({
        ...exit,
        sharesBurned: 1n,
        loanAssets: 1n,
        debtCanceled: 0n,
      }),
    ).toEqual({ minExitAssets: 1n, minSharesBurned: 1n });
  });
});

describe('hasFallbackExitMoved', () => {
  it('takes the same exit, a larger one and one within the tolerance', () => {
    expect(hasFallbackExitMoved(exit, exit)).toBe(false);
    expect(
      hasFallbackExitMoved(exit, { ...exit, loanAssets: 5n * ETHER }),
    ).toBe(false);
    expect(
      hasFallbackExitMoved(exit, {
        ...exit,
        loanAssets: (exit.loanAssets * 9990n) / 10000n,
        collateralSeized: (exit.collateralSeized * 9990n) / 10000n,
      }),
    ).toBe(false);
  });

  it.each([
    ['the loan part', { loanAssets: (4n * ETHER * 9989n) / 10000n }],
    [
      'the collateral part',
      { collateralSeized: (5n * ETHER * 9989n) / 10000n },
    ],
    ['the shares burned', { sharesBurned: (10n * ETHER * 9989n) / 10000n }],
    // more collateral at the same loan part, but for less debt in all
    ['the value of both', { debtCanceled: 5n * ETHER }],
  ])('refuses a fall of %s over the tolerance', (_part, change) => {
    expect(hasFallbackExitMoved(exit, { ...exit, ...change })).toBe(true);
  });

  it('refuses an exit that burns more shares than the form said', () => {
    const partly = { ...exit, sharesBurned: 5n * ETHER };

    expect(hasFallbackExitMoved(partly, exit)).toBe(true);
    expect(
      hasFallbackExitMoved(partly, {
        ...partly,
        sharesBurned: (5n * ETHER * 10005n) / 10000n,
      }),
    ).toBe(false);
  });

  it('refuses a split moved from the loan token to collateral', () => {
    expect(
      hasFallbackExitMoved(exit, {
        ...exit,
        loanAssets: 2n * ETHER,
        collateralSeized: 7n * ETHER,
        debtCanceled: 8n * ETHER,
      }),
    ).toBe(true);
  });
});

describe('getDepositAfterFallbackExit', () => {
  // 20 shares worth 22 wETH
  const deposit = {
    supplyAssets: 22n * ETHER,
    supplyShares: 20n * ETHER,
    loanDecimals: 18,
  };

  it('leaves the deposit of the shares that stay', () => {
    expect(getDepositAfterFallbackExit({ exit, ...deposit })).toEqual({
      depositAfter: 11n * ETHER,
      unfilled: undefined,
    });
  });

  it('leaves nothing after the whole deposit', () => {
    expect(
      getDepositAfterFallbackExit({
        exit: { ...exit, shares: 20n * ETHER, sharesBurned: 20n * ETHER },
        ...deposit,
      }).depositAfter,
    ).toBe(0n);
  });

  it('reports what the vault could not settle', () => {
    const partly = { ...exit, sharesBurned: 6n * ETHER };

    expect(getDepositAfterFallbackExit({ exit: partly, ...deposit })).toEqual({
      // 14 shares stay, 4 of them asked for
      depositAfter: (22n * ETHER * 14n) / 20n,
      unfilled: (22n * ETHER * 4n) / 20n,
    });
  });

  it('does not report a remainder under the digits of the page', () => {
    const partly = { ...exit, sharesBurned: exit.shares - 1000n };

    expect(
      getDepositAfterFallbackExit({ exit: partly, ...deposit }).unfilled,
    ).toBeUndefined();
  });
});

describe('getFallbackExitMarketRefusal', () => {
  const market = {
    isPaused: false,
    hasBadDebt: false,
    routeNow: 'fallback' as const,
    badDebtMessage: 'bad debt',
  };

  it('takes an exit that still goes over the liquidity', () => {
    expect(getFallbackExitMarketRefusal(market)).toBeUndefined();
  });

  it('names the pause first, then bad debt', () => {
    expect(
      getFallbackExitMarketRefusal({
        ...market,
        isPaused: true,
        hasBadDebt: true,
      }),
    ).toBe(LEND_MARKET_PAUSED);
    expect(getFallbackExitMarketRefusal({ ...market, hasBadDebt: true })).toBe(
      'bad debt',
    );
  });

  it('does not name bad debt or the liquidity for what is not read', () => {
    expect(
      getFallbackExitMarketRefusal({ ...market, hasBadDebt: undefined }),
    ).toBe(CHECK_UNAVAILABLE);
    expect(
      getFallbackExitMarketRefusal({ ...market, routeNow: undefined }),
    ).toBe(CHECK_UNAVAILABLE);
  });

  it('stops an amount the vault covers by itself', () => {
    expect(getFallbackExitMarketRefusal({ ...market, routeNow: 'vault' })).toBe(
      LIQUIDITY_CHANGED,
    );
  });
});

describe('checkFallbackExitAtSend', () => {
  const all = { kind: 'all' } as const;
  const part = { kind: 'assets', assets: 9n * ETHER } as const;
  const ok = (answer: typeof exit) => ({ status: 'ok', exit: answer }) as const;

  it('sends the exit of now when it matches the form', () => {
    const exitNow = { ...exit, loanAssets: exit.loanAssets + 1n };

    expect(
      checkFallbackExitAtSend({
        request: all,
        shownExit: exit,
        answerNow: ok(exitNow),
      }),
    ).toEqual({ exit: exitNow });
  });

  it('passes on the reason of the vault', () => {
    expect(
      checkFallbackExitAtSend({
        request: all,
        shownExit: exit,
        answerNow: { status: 'refused', message: 'no' },
      }),
    ).toEqual({ refusal: 'no' });
  });

  it('refuses the whole of another deposit', () => {
    const other = { ...exit, shares: exit.shares + 1n };

    expect(
      checkFallbackExitAtSend({
        request: all,
        shownExit: exit,
        answerNow: ok(other),
      }),
    ).toEqual({ refusal: DEPOSIT_CHANGED });
    // a part by its amount costs other shares as the share price moves
    expect(
      checkFallbackExitAtSend({
        request: part,
        shownExit: exit,
        answerNow: ok(other),
      }),
    ).toEqual({ exit: other });
  });

  it('refuses a split moved to collateral at the same value', () => {
    const moved = {
      ...exit,
      loanAssets: 1n * ETHER,
      collateralSeized: (15n * ETHER) / 2n,
      debtCanceled: 9n * ETHER,
    };

    expect(
      checkFallbackExitAtSend({
        request: all,
        shownExit: exit,
        answerNow: ok(moved),
      }),
    ).toEqual({ refusal: LEND_EXIT_CHANGED });
  });
});

describe('getFallbackExitPreviewState', () => {
  const over = {
    hasWallet: true,
    amount: 5n * ETHER,
    supplyAssets: 10n * ETHER,
    route: 'fallback' as const,
    areLimitsLoading: false,
    isRequested: true,
    answer: undefined,
    hasReadFailed: false,
  };
  const statusOf = (
    change: Partial<Parameters<typeof getFallbackExitPreviewState>[0]>,
  ) => getFallbackExitPreviewState({ ...over, ...change }).status;

  it('is none without a wallet, an amount, or within the liquidity', () => {
    expect(statusOf({ hasWallet: false })).toBe('none');
    expect(statusOf({ amount: null })).toBe('none');
    expect(statusOf({ route: 'vault' })).toBe('none');
  });

  it('is none for an amount over the deposit', () => {
    expect(statusOf({ amount: 11n * ETHER })).toBe('none');
  });

  it('waits for the limits while they load, and not after', () => {
    expect(statusOf({ route: undefined, areLimitsLoading: true })).toBe(
      'pending',
    );
    expect(statusOf({ route: undefined })).toBe('none');
  });

  it('waits for the vault to be asked and to answer', () => {
    expect(statusOf({ isRequested: false })).toBe('pending');
    expect(statusOf({})).toBe('pending');
  });

  it('is ready with the figures of the vault', () => {
    expect(
      getFallbackExitPreviewState({ ...over, answer: { status: 'ok', exit } }),
    ).toEqual({ status: 'ready', exit });
  });

  it('keeps an answer when a later read of it fails', () => {
    expect(
      statusOf({ answer: { status: 'ok', exit }, hasReadFailed: true }),
    ).toBe('ready');
  });

  it('is refused with the reason of the vault', () => {
    expect(
      getFallbackExitPreviewState({
        ...over,
        answer: { status: 'refused', message: 'no' },
      }),
    ).toEqual({ status: 'refused', message: 'no' });
  });

  it('is unavailable when the node did not say, and does not wait on', () => {
    expect(statusOf({ hasReadFailed: true })).toBe('unavailable');
  });
});
