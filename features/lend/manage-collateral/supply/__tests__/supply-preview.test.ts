import { ORACLE_PRICE_SCALE, WAD } from 'modules/lend/math/units';

import { getSupplyPreview } from '../supply-preview';

const ETHER = 10n ** 18n;
const args = {
  amount: 10n * ETHER,
  isStEth: false,
  balance: 100n * ETHER,
  stEthRate: undefined,
  collateral: 40n * ETHER,
  debt: 20n * ETHER,
  buckets: { active: 40n * ETHER, activating: 0n, dust: 0n },
  // one collateral token is worth one loan token
  price: ORACLE_PRICE_SCALE,
  lltv: (WAD * 9n) / 10n,
  minDeposit: ETHER,
  minActivation: 10n * ETHER,
  hasInstantActivation: false,
};

describe('getSupplyPreview', () => {
  it('adds the supply to the collateral and projects the health', () => {
    const preview = getSupplyPreview(args);

    expect(preview.collateralAfter).toBe(50n * ETHER);
    // debt 20 against 50: LTV 40%, health 50 * 0.9 / 20 = 2.25
    expect(preview.ltv).toBe((WAD * 4n) / 10n);
    expect(preview.healthFactorHundredths).toBe(225n);
    expect(preview.healthLevel).toBe('safe');
  });

  it('shows the position as it is for an empty amount', () => {
    const preview = getSupplyPreview({ ...args, amount: null });

    expect(preview.collateralAfter).toBeUndefined();
    expect(preview.ltv).toBe(WAD / 2n);
    expect(preview.maturation.state).toBe('empty');
  });

  it('does not count an amount over the balance', () => {
    const preview = getSupplyPreview({ ...args, amount: 101n * ETHER });

    expect(preview.collateralAfter).toBeUndefined();
    expect(preview.maturation.state).toBe('empty');
    // its value is still known, for the line under the input
    expect(preview.typedCollateral).toBe(101n * ETHER);
  });

  it('has no debt figures without debt', () => {
    const preview = getSupplyPreview({ ...args, debt: 0n });

    expect(preview.ltv).toBe(0n);
    expect(preview.healthLevel).toBe('safe');
  });

  it('has no health figures without a price or a read position', () => {
    expect(getSupplyPreview({ ...args, price: undefined }).ltv).toBeUndefined();
    const unread = getSupplyPreview({
      ...args,
      collateral: undefined,
      debt: undefined,
      buckets: undefined,
    });

    expect(unread.collateralAfter).toBeUndefined();
    expect(unread.ltv).toBeUndefined();
    expect(unread.healthLevel).toBeUndefined();
  });

  it('marks the bar when the market refuses the deposit', () => {
    const preview = getSupplyPreview({
      ...args,
      amount: 3n * ETHER,
      buckets: { active: 0n, activating: 0n, dust: 0n },
    });

    expect(preview.maturation.state).toBe('blocked');
  });
});
