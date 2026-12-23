import {
  STETH_RATE_SCALE,
  STETH_WRAP_SLACK,
  stEthDepositFor,
  stEthDepositInWstEth,
  stEthForWstEth,
  stEthToWstEth,
  stEthWithdrawInWstEth,
  stEthWithdrawnFrom,
  wstEthToStEth,
  type StEthRate,
} from '../steth';

// 1 wstETH = 1.25 stETH
const rate: StEthRate = {
  wstEthPerStEth: (STETH_RATE_SCALE * 4n) / 5n,
  stEthPerWstEth: (STETH_RATE_SCALE * 5n) / 4n,
};
const ETHER = 10n ** 18n;

describe('stETH and wstETH amounts', () => {
  it('converts both ways and rounds down', () => {
    expect(stEthToWstEth(5n * ETHER, rate)).toBe(4n * ETHER);
    expect(wstEthToStEth(4n * ETHER, rate)).toBe(5n * ETHER);
    expect(stEthToWstEth(3n, rate)).toBe(2n);
    expect(wstEthToStEth(3n, rate)).toBe(3n);
  });

  it('finds the least stETH that gives the wstETH amount', () => {
    for (const wstEth of [1n, 2n, 3n, 7n, 4n * ETHER + 1n]) {
      const stEth = stEthForWstEth(wstEth, rate);

      expect(stEthToWstEth(stEth, rate)).toBeGreaterThanOrEqual(wstEth);
      expect(stEthToWstEth(stEth - 1n, rate)).toBeLessThan(wstEth);
    }
  });

  it('is zero without a rate, not a division by zero', () => {
    const noRate = { wstEthPerStEth: 0n, stEthPerWstEth: 0n };

    expect(stEthForWstEth(ETHER, noRate)).toBe(0n);
    expect(stEthWithdrawInWstEth(ETHER, noRate)).toBe(0n);
  });
});

describe('amounts planned through stETH', () => {
  it('takes out enough wstETH to pay the stETH amount with the slack', () => {
    const wstEth = stEthWithdrawInWstEth(5n * ETHER, rate);

    expect(wstEthToStEth(wstEth, rate)).toBeGreaterThanOrEqual(
      5n * ETHER + STETH_WRAP_SLACK,
    );
    expect(stEthWithdrawnFrom(wstEth, rate)).toBeGreaterThanOrEqual(5n * ETHER);
    // and no more than it needs
    expect(wstEthToStEth(wstEth - 1n, rate)).toBeLessThan(
      5n * ETHER + STETH_WRAP_SLACK,
    );
  });

  it('promises less stETH than the plain conversion by the slack', () => {
    expect(stEthWithdrawnFrom(4n * ETHER, rate)).toBe(
      5n * ETHER - STETH_WRAP_SLACK,
    );
    expect(stEthWithdrawnFrom(1n, rate)).toBe(0n);
  });

  it('deposits enough stETH for the wstETH amount with the slack', () => {
    const stEth = stEthDepositFor(4n * ETHER, rate);

    expect(stEthToWstEth(stEth, rate)).toBeGreaterThanOrEqual(
      4n * ETHER + STETH_WRAP_SLACK,
    );
    expect(stEthDepositInWstEth(stEth, rate)).toBeGreaterThanOrEqual(
      4n * ETHER,
    );
    expect(stEthToWstEth(stEth - 1n, rate)).toBeLessThan(
      4n * ETHER + STETH_WRAP_SLACK,
    );
  });

  it('promises less wstETH for a deposit than the plain conversion', () => {
    expect(stEthDepositInWstEth(5n * ETHER, rate)).toBe(
      4n * ETHER - STETH_WRAP_SLACK,
    );
    expect(stEthDepositInWstEth(1n, rate)).toBe(0n);
  });
});
