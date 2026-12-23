import { STETH_RATE_SCALE } from 'modules/lend';

import { STETH_DATA_UNAVAILABLE } from '../../collateral-tokens';
import {
  BELOW_MIN_WITHDRAWAL,
  EXCEEDS_AVAILABLE,
  LIMIT_CHANGED,
  checkWithdrawal,
  getCollateralToSend,
  getFollowedWithdrawMax,
  getWithdrawLockReason,
} from '../withdraw-rules';

const ETHER = 10n ** 18n;
const rate = {
  wstEthPerStEth: (STETH_RATE_SCALE * 4n) / 5n,
  stEthPerWstEth: (STETH_RATE_SCALE * 5n) / 4n,
};
const limit = { min: 2n * ETHER, max: 8n * ETHER, clearsInactive: true };
const wstEth = { isStEth: false, stEthRate: undefined, limit };
const stEth = { isStEth: true, stEthRate: rate, limit };

describe('checkWithdrawal', () => {
  it('takes an amount within the limit', () => {
    expect(checkWithdrawal({ ...wstEth, amount: 2n * ETHER })).toEqual({
      collateral: 2n * ETHER,
    });
    expect(checkWithdrawal({ ...wstEth, amount: 8n * ETHER })).toEqual({
      collateral: 8n * ETHER,
    });
  });

  it('refuses an amount over the limit', () => {
    expect(checkWithdrawal({ ...wstEth, amount: 8n * ETHER + 1n })).toEqual({
      refusal: EXCEEDS_AVAILABLE,
    });
    // the stETH maximum is 10 less the room of the unwrap
    expect(checkWithdrawal({ ...stEth, amount: 10n * ETHER })).toEqual({
      refusal: EXCEEDS_AVAILABLE,
    });
  });

  it('refuses an amount that leaves a part of the inactive collateral', () => {
    expect(checkWithdrawal({ ...wstEth, amount: 2n * ETHER - 1n })).toEqual({
      refusal: BELOW_MIN_WITHDRAWAL,
    });
    // 2.4 stETH is under 2 wstETH
    expect(checkWithdrawal({ ...stEth, amount: (24n * ETHER) / 10n })).toEqual({
      refusal: BELOW_MIN_WITHDRAWAL,
    });
  });

  it('takes the stETH amount in wstETH', () => {
    expect(checkWithdrawal({ ...stEth, amount: 5n * ETHER })).toEqual({
      collateral: 4n * ETHER + 8n,
    });
    expect(checkWithdrawal({ ...stEth, amount: 10n * ETHER - 10n })).toEqual({
      collateral: 8n * ETHER,
    });
  });

  it('cannot check stETH without its rate', () => {
    expect(
      checkWithdrawal({ ...stEth, stEthRate: undefined, amount: ETHER }),
    ).toEqual({ refusal: STETH_DATA_UNAVAILABLE });
  });
});

describe('getCollateralToSend', () => {
  const shown = { shownCollateral: 8n * ETHER, isStEth: false };

  it('sends what the form showed while the limit allows it', () => {
    expect(getCollateralToSend({ ...shown, limit })).toEqual({
      collateral: 8n * ETHER,
    });
  });

  it('never sends more than the form showed, however the limit grew', () => {
    expect(
      getCollateralToSend({ ...shown, limit: { ...limit, max: 100n * ETHER } }),
    ).toEqual({ collateral: 8n * ETHER });
  });

  it('sends the whole limit when it moved a little under the amount', () => {
    const max = 8n * ETHER - 1000n;

    expect(getCollateralToSend({ ...shown, limit: { ...limit, max } })).toEqual(
      { collateral: max },
    );
  });

  it('refuses when the limit moved further under the amount', () => {
    // one part in ten thousand is the most
    const max = 8n * ETHER - (8n * ETHER) / 10_000n - 1n;

    expect(getCollateralToSend({ ...shown, limit: { ...limit, max } })).toEqual(
      { refusal: LIMIT_CHANGED },
    );
    expect(
      getCollateralToSend({ ...shown, limit: { ...limit, max: 0n } }),
    ).toEqual({ refusal: LIMIT_CHANGED });
  });

  it('refuses an amount the new minimum is over', () => {
    expect(
      getCollateralToSend({
        shownCollateral: ETHER,
        isStEth: false,
        limit,
      }),
    ).toEqual({ refusal: LIMIT_CHANGED });
  });
});

describe('getFollowedWithdrawMax', () => {
  it('follows the maximum down', () => {
    expect(
      getFollowedWithdrawMax({ amount: 10n, previousMax: 10n, nextMax: 9n }),
    ).toBe(9n);
  });

  it('does not follow the maximum up', () => {
    expect(
      getFollowedWithdrawMax({ amount: 10n, previousMax: 10n, nextMax: 50n }),
    ).toBeUndefined();
  });

  it('keeps an amount that was not the maximum', () => {
    expect(
      getFollowedWithdrawMax({ amount: 5n, previousMax: 10n, nextMax: 9n }),
    ).toBeUndefined();
  });
});

describe('getWithdrawLockReason', () => {
  const WAD = 10n ** 18n;
  // one collateral token is worth one loan token
  const price = 10n ** 36n;
  const market = { lltv: (WAD * 9n) / 10n, liquidationBuffer: 0n };
  const none = { min: 0n, max: 0n, clearsInactive: false };
  const args = {
    limit: none,
    buckets: { active: 10n * ETHER, activating: 0n, dust: 0n },
    debt: 9n * ETHER,
    price,
    market,
    minActivation: ETHER,
  };

  it('names the debt that holds all of the active collateral', () => {
    expect(getWithdrawLockReason(args)).toBe('debt');
  });

  it('names the minimum for a loan when it asks for more than the debt', () => {
    expect(
      getWithdrawLockReason({
        ...args,
        debt: ETHER,
        minActivation: 10n * ETHER,
      }),
    ).toBe('minimum');
  });

  it('names a maturing lot that could leave without its lock', () => {
    expect(
      getWithdrawLockReason({
        ...args,
        buckets: { active: 5n * ETHER, activating: 10n * ETHER, dust: 0n },
        debt: 0n,
      }),
    ).toBe('maturing');
  });

  it('says nothing when some collateral can leave or the limit is not known', () => {
    expect(
      getWithdrawLockReason({ ...args, limit: { ...none, max: 1n } }),
    ).toBeUndefined();
    expect(
      getWithdrawLockReason({ ...args, limit: undefined }),
    ).toBeUndefined();
    expect(
      getWithdrawLockReason({ ...args, buckets: undefined }),
    ).toBeUndefined();
  });

  it('says nothing for a position with no collateral and no debt', () => {
    expect(
      getWithdrawLockReason({
        ...args,
        buckets: { active: 0n, activating: 0n, dust: 0n },
        debt: 0n,
      }),
    ).toBeUndefined();
  });
});
