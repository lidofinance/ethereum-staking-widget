import { ORACLE_PRICE_SCALE, WAD } from 'modules/lend/math/units';

import { getWithdrawPreview } from '../withdraw-preview';

const ETHER = 10n ** 18n;
const args = {
  amount: 10n * ETHER,
  isStEth: false,
  stEthRate: undefined,
  collateral: 50n * ETHER,
  debt: 20n * ETHER,
  buckets: { active: 50n * ETHER, activating: 0n, dust: 0n },
  limit: { min: 0n, max: 25n * ETHER, clearsInactive: false },
  // one collateral token is worth one loan token
  price: ORACLE_PRICE_SCALE,
  market: { lltv: (WAD * 9n) / 10n },
  minActivation: ETHER,
};

describe('getWithdrawPreview', () => {
  it('takes the withdrawal off the collateral and projects the LTV', () => {
    const preview = getWithdrawPreview(args);

    expect(preview.typedCollateral).toBe(10n * ETHER);
    expect(preview.isOutOfRange).toBe(false);
    expect(preview.ltvNow).toBe((WAD * 4n) / 10n);
    expect(preview.healthLevelNow).toBe('safe');
    expect(preview.collateralAfter).toBe(40n * ETHER);
    // debt 20 against 40
    expect(preview.ltvAfter).toBe(WAD / 2n);
    expect(preview.healthLevelAfter).toBe('moderate');
    expect(preview.breakdown?.active).toEqual({
      before: 50n * ETHER,
      after: 40n * ETHER,
    });
  });

  it('shows the position as it is for an empty amount', () => {
    const preview = getWithdrawPreview({ ...args, amount: null });

    expect(preview.isOutOfRange).toBe(false);
    expect(preview.collateralAfter).toBeUndefined();
    expect(preview.ltvAfter).toBeUndefined();
    expect(preview.breakdown?.active).toEqual({ before: 50n * ETHER });
  });

  it('does not count an amount the market refuses', () => {
    const preview = getWithdrawPreview({ ...args, amount: 26n * ETHER });

    expect(preview.isOutOfRange).toBe(true);
    expect(preview.collateralAfter).toBeUndefined();
    expect(preview.breakdown?.withdrawable).toEqual({ before: 25n * ETHER });
    // its value is still known, for the line under the input
    expect(preview.typedCollateral).toBe(26n * ETHER);
  });

  it('has no LTV after the withdrawal without a price', () => {
    const preview = getWithdrawPreview({ ...args, price: undefined });

    expect(preview.collateralAfter).toBe(40n * ETHER);
    expect(preview.ltvAfter).toBeUndefined();
  });

  it('has nothing to show until the position is read', () => {
    const preview = getWithdrawPreview({
      ...args,
      collateral: undefined,
      debt: undefined,
      buckets: undefined,
      limit: undefined,
    });

    expect(preview.collateralAfter).toBeUndefined();
    expect(preview.breakdown).toBeUndefined();
    expect(preview.lockReason).toBeUndefined();
    expect(preview.ltvNow).toBeUndefined();
  });

  it('shows the parts in stETH for a stETH payout', () => {
    const scale = 10n ** 27n;
    const preview = getWithdrawPreview({
      ...args,
      isStEth: true,
      stEthRate: {
        wstEthPerStEth: (scale * 4n) / 5n,
        stEthPerWstEth: (scale * 5n) / 4n,
      },
      amount: null,
    });

    expect(preview.breakdown?.active).toEqual({
      before: (50n * ETHER * 5n) / 4n,
    });
  });

  it('names what holds the whole collateral', () => {
    const preview = getWithdrawPreview({
      ...args,
      amount: null,
      // 46 at 89% needs more than the 50 of collateral
      debt: 46n * ETHER,
      limit: { min: 0n, max: 0n, clearsInactive: false },
    });

    expect(preview.lockReason).toBe('debt');
  });

  it('gives the active collateral that stays for a loan when it is over the debt', () => {
    const preview = getWithdrawPreview({
      ...args,
      amount: null,
      debt: ETHER,
      minActivation: 10n * ETHER,
    });

    expect(preview.activeFloor).toBe(10n * ETHER);
    expect(getWithdrawPreview(args).activeFloor).toBeUndefined();
  });
});
