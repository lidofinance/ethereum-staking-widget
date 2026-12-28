import { ratePerSecondToApy, supplyRatePerSecond } from '../rates';

// Reference values of the lend-ui test suite: the results must not change.

const E18 = 10n ** 18n;

describe('ratePerSecondToApy', () => {
  it('compounds a WAD per-second rate into an annual percent', () => {
    expect(
      [
        0n,
        1n,
        1_268_391_679n,
        1_585_489_599n,
        3_170_979_198n,
        31_709_791_983n,
        63_419_583_967n,
        E18,
      ].map(ratePerSecondToApy),
    ).toMatchInlineSnapshot(`
      [
        0,
        3.153600000049726e-9,
        4.081077415447791,
        5.127109632811421,
        10.517091788730333,
        171.82817852954273,
        638.9055630196511,
        undefined,
      ]
    `);
  });
});

describe('supplyRatePerSecond', () => {
  it('scales the borrow rate by utilization and fee', () => {
    const cases: Array<[bigint, bigint, bigint, bigint]> = [
      [1_585_489_599n, 0n, 0n, 0n],
      [1_585_489_599n, 100n * E18, 0n, 0n],
      [1_585_489_599n, 100n * E18, 90n * E18, 0n],
      [1_585_489_599n, 100n * E18, 90n * E18, E18 / 10n],
      [1_585_489_599n, 100n * E18, 90n * E18, E18],
      [1_585_489_599n, 3n, 1n, 0n],
      [7n, 3n, 2n, 1n],
      [
        1_585_489_599n,
        1_000n * 10n ** 6n,
        999n * 10n ** 6n,
        50_000_000_000_000_000n,
      ],
      [1_585_489_599n, 100n * E18, 120n * E18, 0n],
    ];
    expect(
      cases.map(([rate, supply, borrow, fee]) =>
        supplyRatePerSecond(rate, supply, borrow, fee),
      ),
    ).toMatchInlineSnapshot(`
      [
        0n,
        0n,
        1426940639n,
        1284246575n,
        0n,
        528496533n,
        3n,
        1504708903n,
        1902587518n,
      ]
    `);
  });
});
