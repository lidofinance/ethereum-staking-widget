import { WAD } from 'modules/lend';

import { getBorrowPreview } from '../borrow-preview';

const ETHER = 10n ** 18n;
const args = {
  amount: 10n * ETHER,
  debt: 20n * ETHER,
  room: 60n * ETHER,
  activeValue: 100n * ETHER,
  activeCollateral: 100n * ETHER,
  liquidity: 500n * ETHER,
  minActivation: 10n * ETHER,
  lltv: (WAD * 9n) / 10n,
};

describe('getBorrowPreview', () => {
  it('adds the loan to the debt and projects the LTV', () => {
    const preview = getBorrowPreview(args);

    expect(preview.limit).toEqual({
      max: 60n * ETHER,
      isLiquidityLimited: false,
    });
    expect(preview.overReason).toBeUndefined();
    expect(preview.ltvNow).toBe(WAD / 5n);
    expect(preview.healthLevelNow).toBe('safe');
    expect(preview.debtAfter).toBe(30n * ETHER);
    expect(preview.ltvAfter).toBe((WAD * 3n) / 10n);
    expect(preview.healthLevelAfter).toBe('safe');
    expect(preview.sliderLtv).toBe((WAD * 3n) / 10n);
    expect(preview.isHeldByLiquidity).toBe(false);
  });

  it('reads the maximum loan as the LTV the room was counted to', () => {
    // a room of 60 on a debt of 20 against 100 is 80%
    const preview = getBorrowPreview({ ...args, amount: 60n * ETHER });

    expect(preview.ltvAfter).toBe((WAD * 8n) / 10n);
  });

  it('shows the position as it is for an empty amount', () => {
    const preview = getBorrowPreview({ ...args, amount: null });

    expect(preview.debtAfter).toBeUndefined();
    expect(preview.ltvAfter).toBeUndefined();
    expect(preview.ltvNow).toBe(WAD / 5n);
  });

  it('names the collateral for an amount over what it backs', () => {
    const preview = getBorrowPreview({ ...args, amount: 61n * ETHER });

    expect(preview.overReason).toBe('capacity');
    expect(preview.debtAfter).toBeUndefined();
    // the slider stays at the limit, not at the present LTV
    expect(preview.sliderLtv).toBe((WAD * 8n) / 10n);
  });

  it('names the market when it has less than the collateral backs', () => {
    const preview = getBorrowPreview({
      ...args,
      liquidity: 5n * ETHER,
      amount: 6n * ETHER,
    });

    expect(preview.limit?.isLiquidityLimited).toBe(true);
    expect(preview.overReason).toBe('liquidity');
    expect(preview.isHeldByLiquidity).toBe(true);
  });

  it('says the market holds the loan at its maximum too, not only over it', () => {
    const held = { ...args, liquidity: 5n * ETHER };

    expect(
      getBorrowPreview({ ...held, amount: 5n * ETHER }).isHeldByLiquidity,
    ).toBe(true);
    expect(
      getBorrowPreview({ ...held, amount: 4n * ETHER }).isHeldByLiquidity,
    ).toBe(false);
    expect(getBorrowPreview({ ...held, amount: null }).isHeldByLiquidity).toBe(
      false,
    );
  });

  it('names the activation minimum when the active collateral is under it', () => {
    const preview = getBorrowPreview({
      ...args,
      room: 0n,
      activeCollateral: 5n * ETHER,
      amount: ETHER,
    });

    expect(preview.overReason).toBe('belowActivation');
    expect(preview.isHeldByActivation).toBe(true);
  });

  it('says the activation minimum holds the loan before an amount is typed', () => {
    const held = { ...args, room: 0n, activeCollateral: 5n * ETHER };

    expect(getBorrowPreview({ ...held, amount: null }).isHeldByActivation).toBe(
      true,
    );
    expect(getBorrowPreview({ ...args, amount: null }).isHeldByActivation).toBe(
      false,
    );
  });

  it('has no place for the slider when the LTV is not known', () => {
    expect(
      getBorrowPreview({ ...args, amount: null, activeValue: 0n }).sliderLtv,
    ).toBeUndefined();
  });

  it('has no limit until the position and the market are read', () => {
    expect(
      getBorrowPreview({ ...args, room: undefined }).limit,
    ).toBeUndefined();
    const unread = getBorrowPreview({
      ...args,
      liquidity: undefined,
      debt: undefined,
      activeValue: undefined,
    });

    expect(unread.limit).toBeUndefined();
    expect(unread.overReason).toBeUndefined();
    expect(unread.ltvNow).toBeUndefined();
    expect(unread.debtAfter).toBeUndefined();
  });
});
