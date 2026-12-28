import {
  STETH_RATE_SCALE,
  STETH_WRAP_SLACK,
  type StEthRate,
} from 'modules/lend';

import {
  getAmountForCollateral,
  getMaturationProgress,
  getSuppliedCollateral,
  getSupplyDepositBlock,
} from '../supply-amounts';

const ETHER = 10n ** 18n;
// 1 wstETH = 1.25 stETH
const stEthRate: StEthRate = {
  wstEthPerStEth: (STETH_RATE_SCALE * 4n) / 5n,
  stEthPerWstEth: (STETH_RATE_SCALE * 5n) / 4n,
};

describe('getSuppliedCollateral', () => {
  it('is the amount itself for the collateral token', () => {
    expect(
      getSuppliedCollateral({ isStEth: false, amount: ETHER, stEthRate }),
    ).toBe(ETHER);
  });

  it('wraps stETH at the rate and keeps the room of its transfer', () => {
    expect(
      getSuppliedCollateral({ isStEth: true, amount: 5n * ETHER, stEthRate }),
    ).toBe(4n * ETHER - STETH_WRAP_SLACK);
  });

  it('has no answer for stETH without a rate', () => {
    expect(
      getSuppliedCollateral({
        isStEth: true,
        amount: ETHER,
        stEthRate: undefined,
      }),
    ).toBeUndefined();
  });
});

describe('getAmountForCollateral', () => {
  it('gives a stETH amount that puts at least the collateral on the position', () => {
    const collateral = 4n * ETHER;
    const stEth = getAmountForCollateral({
      isStEth: true,
      collateral,
      stEthRate,
    });

    expect(stEth).toBeDefined();
    expect(
      getSuppliedCollateral({ isStEth: true, amount: stEth ?? 0n, stEthRate }),
    ).toBeGreaterThanOrEqual(collateral);
    expect(
      getSuppliedCollateral({
        isStEth: true,
        amount: (stEth ?? 0n) - 1n,
        stEthRate,
      }),
    ).toBeLessThan(collateral);
  });
});

describe('getSupplyDepositBlock', () => {
  const args = {
    suppliedCollateral: 10n,
    isStEth: false,
    buckets: { active: 0n, activating: 0n, dust: 0n },
    minDeposit: 5n,
    minActivation: 10n,
    hasInstantActivation: false,
  };

  it('takes a first deposit at the threshold and refuses one under it', () => {
    expect(getSupplyDepositBlock(args)).toBeUndefined();
    expect(getSupplyDepositBlock({ ...args, suppliedCollateral: 9n })).toBe(
      'belowMinActivation',
    );
    expect(getSupplyDepositBlock({ ...args, suppliedCollateral: 4n })).toBe(
      'belowMinDeposit',
    );
  });

  it('takes a small top-up of matured collateral', () => {
    expect(
      getSupplyDepositBlock({
        ...args,
        suppliedCollateral: 6n,
        buckets: { active: 20n, activating: 0n, dust: 0n },
      }),
    ).toBeUndefined();
  });

  it('applies instant activation to the collateral token only', () => {
    const instant = {
      ...args,
      suppliedCollateral: 1n,
      hasInstantActivation: true,
    };

    expect(getSupplyDepositBlock(instant)).toBeUndefined();
    // the adapter makes a stETH deposit, and it has no instant activation
    expect(getSupplyDepositBlock({ ...instant, isStEth: true })).toBe(
      'belowMinDeposit',
    );
  });
});

describe('getMaturationProgress', () => {
  const args = {
    isStEth: false,
    amount: null,
    dust: 0n,
    minActivation: 10n * ETHER,
    depositBlock: undefined,
    stEthRate,
  };

  it('is empty with no amount and no waiting collateral', () => {
    expect(getMaturationProgress(args)).toEqual({
      value: 0n,
      threshold: 10n * ETHER,
      ratio: 0,
      state: 'empty',
    });
  });

  it('counts the waiting collateral with the deposit', () => {
    expect(
      getMaturationProgress({ ...args, dust: 2n * ETHER, amount: 3n * ETHER }),
    ).toMatchObject({ value: 5n * ETHER, ratio: 0.5, state: 'allowed' });
  });

  it('is reached at the threshold and full above it', () => {
    expect(
      getMaturationProgress({ ...args, amount: 10n * ETHER }),
    ).toMatchObject({ ratio: 1, state: 'reached' });
    expect(getMaturationProgress({ ...args, amount: 25n * ETHER }).ratio).toBe(
      1,
    );
  });

  it('is blocked when the market refuses the deposit', () => {
    expect(
      getMaturationProgress({
        ...args,
        amount: 3n * ETHER,
        depositBlock: 'belowMinActivation',
      }).state,
    ).toBe('blocked');
  });

  it('shows stETH figures whose threshold is reached by the typed gap', () => {
    const progress = getMaturationProgress({
      ...args,
      isStEth: true,
      dust: 2n * ETHER,
      amount: null,
    });
    const gap = (progress.threshold ?? 0n) - (progress.value ?? 0n);

    // 2 wstETH of waiting collateral is 2.5 stETH
    expect(progress.value).toBe((5n * ETHER) / 2n);
    expect(
      getSuppliedCollateral({ isStEth: true, amount: gap, stEthRate }),
    ).toBeGreaterThanOrEqual(8n * ETHER);
  });

  it('has no figures for stETH without a rate', () => {
    expect(
      getMaturationProgress({
        ...args,
        isStEth: true,
        amount: ETHER,
        stEthRate: undefined,
      }),
    ).toMatchObject({ value: undefined, threshold: undefined });
  });

  it('is full when the market has no threshold', () => {
    expect(
      getMaturationProgress({ ...args, minActivation: 0n, amount: 1n }),
    ).toMatchObject({ ratio: 1, state: 'reached' });
  });
});
