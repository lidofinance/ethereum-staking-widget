import {
  borrowCapacity,
  collateralValueInLoan,
  collateralWithdrawLimit,
  healthFactorHundredths,
  liquidationIncentiveFactor,
  maxBorrow,
  remainingBorrow,
  safeLltv,
  type CollateralPosition,
  type MarketLltv,
} from '../collateral';

// Reference values of the lend-ui test suite: the results must not change.

const E18 = 10n ** 18n;
const E16 = 10n ** 16n;
const E6 = 10n ** 6n;
const PRICE_ETH = 1_200_000_000_000_000_000_000_000_000_000_000_000n;
const PRICE_USD = 1_090_000_000_000_000_000_000_000n;
const LLTV = 860_000_000_000_000_000n;
const LIQUIDATION_BUFFER = E16;

const atLltv = (lltv: bigint): MarketLltv => ({
  lltv,
  liquidationBuffer: LIQUIDATION_BUFFER,
});

describe('collateralValueInLoan', () => {
  it('floors collateral × price / 1e36', () => {
    const cases: Array<[bigint, bigint]> = [
      [0n, PRICE_ETH],
      [10n * E18, 0n],
      [10n * E18, PRICE_ETH],
      [1n, PRICE_ETH],
      [1_000n * E18, PRICE_USD],
      [1n, PRICE_USD],
      [999_999_999_999n, PRICE_USD],
      [2n ** 128n, PRICE_ETH],
    ];
    expect(cases.map(([c, p]) => collateralValueInLoan(c, p)))
      .toMatchInlineSnapshot(`
      [
        0n,
        0n,
        12000000000000000000n,
        1n,
        1090000000n,
        0n,
        1n,
        408338840305126156156049528918121853747n,
      ]
    `);
  });
});

describe('maxBorrow', () => {
  it('floors value × lltv / WAD', () => {
    const cases: Array<[bigint, bigint]> = [
      [0n, LLTV],
      [12n * E18, 0n],
      [12n * E18, LLTV],
      [1n, LLTV],
      [7n, 999_999_999_999_999_999n],
      [1_090n * E6, LLTV],
    ];
    expect(cases.map(([v, l]) => maxBorrow(v, l))).toMatchInlineSnapshot(`
      [
        0n,
        0n,
        10320000000000000000n,
        0n,
        6n,
        937400000n,
      ]
    `);
  });
});

describe('borrowCapacity', () => {
  it('is zero under minActivation', () => {
    const cases: Array<[bigint, bigint, bigint]> = [
      [0n, 0n, 0n],
      [10n * E18, 12n * E18, 10n * E18],
      [10n * E18 - 1n, 12n * E18, 10n * E18],
      [20n * E18, 24n * E18, 0n],
    ];
    expect(cases.map(([a, v, m]) => borrowCapacity(a, v, m)))
      .toMatchInlineSnapshot(`
      [
        0n,
        12000000000000000000n,
        0n,
        24000000000000000000n,
      ]
    `);
  });
});

describe('remainingBorrow', () => {
  it('never goes negative', () => {
    const cases: Array<[bigint, bigint, bigint]> = [
      [12n * E18, LLTV, 0n],
      [12n * E18, LLTV, 5n * E18],
      [12n * E18, LLTV, 10_320_000_000_000_000_000n],
      [12n * E18, LLTV, 11n * E18],
      [0n, LLTV, 0n],
      [1_090n * E6, LLTV, 500n * E6],
    ];
    expect(cases.map(([v, l, d]) => remainingBorrow(v, l, d)))
      .toMatchInlineSnapshot(`
      [
        10320000000000000000n,
        5320000000000000000n,
        0n,
        0n,
        0n,
        437400000n,
      ]
    `);
  });
});

describe('healthFactorHundredths', () => {
  it('floors the factor in hundredths', () => {
    const cases: Array<[bigint, bigint, bigint]> = [
      [12n * E18, LLTV, 5n * E18],
      [12n * E18, LLTV, 10_320_000_000_000_000_000n],
      [12n * E18, LLTV, 10_320_000_000_000_000_001n],
      [0n, LLTV, E18],
      [12n * E18, LLTV, 1n],
      [1_090n * E6, LLTV, 500n * E6],
    ];
    expect(cases.map(([v, l, d]) => healthFactorHundredths(v, l, d)))
      .toMatchInlineSnapshot(`
      [
        206n,
        100n,
        99n,
        0n,
        1032000000000000000000n,
        187n,
      ]
    `);
  });

  it('has no factor without debt', () => {
    expect(healthFactorHundredths(E18, LLTV, 0n)).toBeUndefined();
  });
});

describe('liquidationIncentiveFactor', () => {
  it('follows LidoLend.liquidate and caps at the max factor', () => {
    expect(
      [
        0n,
        1n,
        50n * E16,
        62n * E16,
        77n * E16,
        80n * E16,
        86n * E16,
        91_500_000_000_000_000n,
        94_500_000_000_000_000n,
        96n * E16,
        98n * E16,
        100n * E16 - 1n,
        100n * E16,
      ].map(liquidationIncentiveFactor),
    ).toMatchInlineSnapshot(`
      [
        1150000000000000000n,
        1150000000000000000n,
        1150000000000000000n,
        1128668171557562076n,
        1074113856068743286n,
        1063829787234042553n,
        1043841336116910229n,
        1150000000000000000n,
        1150000000000000000n,
        1012145748987854251n,
        1006036217303822937n,
        1000000000000000000n,
        1000000000000000000n,
      ]
    `);
  });
});

describe('safeLltv', () => {
  it('takes the buffer the market sets', () => {
    expect(
      safeLltv({ lltv: LLTV, liquidationBuffer: 50_000_000_000_000_000n }),
    ).toBe(810_000_000_000_000_000n);
  });

  it('subtracts the 1% buffer, floored at zero', () => {
    expect(
      [0n, 1n, LIQUIDATION_BUFFER, LIQUIDATION_BUFFER + 1n, LLTV, E18].map(
        (lltv) => safeLltv(atLltv(lltv)),
      ),
    ).toMatchInlineSnapshot(`
      [
        0n,
        0n,
        0n,
        1n,
        850000000000000000n,
        990000000000000000n,
      ]
    `);
  });
});

describe('collateralWithdrawLimit after the activating lock', () => {
  const position = (
    active: bigint,
    activating: bigint,
    dust: bigint,
    debt: bigint,
  ): CollateralPosition => ({ active, activating, dust, debt });

  it.each([
    { active: 8_405n, dust: 1_599n, max: 0n },
    { active: 10_000n, dust: 0n, max: 0n },
    { active: 10_000n, dust: 1_599n, max: 1_599n },
    { active: 10_001n, dust: 0n, max: 1n },
  ])(
    'keeps the minimum active after a settlement ($active, $dust)',
    ({ active, dust, max }) => {
      const market = atLltv(LLTV);
      const debt = 500n;
      const minActivation = 10_000n;
      expect(
        collateralWithdrawLimit(
          position(active, 0n, dust, debt),
          market,
          PRICE_ETH,
          minActivation,
          'unlocked',
        ).max,
      ).toBe(max);
    },
  );

  it('takes inactive collateral only all at once', () => {
    const cases: Array<
      [CollateralPosition, bigint, bigint | undefined, bigint | undefined]
    > = [
      [position(0n, 0n, 0n, 0n), LLTV, PRICE_ETH, undefined],
      [position(20n * E18, 0n, 0n, 0n), LLTV, PRICE_ETH, undefined],
      [position(20n * E18, 0n, 0n, 5n * E18), LLTV, PRICE_ETH, 0n],
      [position(20n * E18, 0n, 0n, 5n * E18), LLTV, PRICE_ETH, 10n * E18],
      [position(20n * E18, 3n * E18, 2n * E18, 0n), LLTV, PRICE_ETH, 10n * E18],
      [position(20n * E18, 3n * E18, 2n * E18, 5n * E18), LLTV, PRICE_ETH, 0n],
      [
        position(20n * E18, 3n * E18, 2n * E18, 5n * E18),
        LLTV,
        PRICE_ETH,
        10n * E18,
      ],
      [
        position(20n * E18, 3n * E18, 2n * E18, 5n * E18),
        LLTV,
        PRICE_ETH,
        25n * E18,
      ],
      [position(5n * E18, 3n * E18, 0n, 5n * E18), LLTV, PRICE_ETH, 0n],
      [position(20n * E18, 3n * E18, 0n, 5n * E18), LLTV, undefined, 0n],
      [position(0n, 3n * E18, 2n * E18, 0n), LLTV, undefined, 0n],
      [position(0n, 3n * E18, 0n, 1n), LLTV, PRICE_ETH, 0n],
      [
        position(6n * E18, 0n, 0n, 6_191_999_999_999_999_999n),
        LLTV,
        PRICE_ETH,
        0n,
      ],
      [position(1_000n * E18, 10n * E18, 1n, 500n * E6), LLTV, PRICE_USD, 0n],
    ];
    expect(
      cases.map(([p, lltv, price, minActivation]) =>
        collateralWithdrawLimit(
          p,
          atLltv(lltv),
          price,
          minActivation,
          'unlocked',
        ),
      ),
    ).toMatchInlineSnapshot(`
      [
        {
          "clearsInactive": false,
          "max": 0n,
          "min": 0n,
        },
        {
          "clearsInactive": false,
          "max": 20000000000000000000n,
          "min": 0n,
        },
        {
          "clearsInactive": false,
          "max": 15098039215686274509n,
          "min": 0n,
        },
        {
          "clearsInactive": false,
          "max": 10000000000000000000n,
          "min": 0n,
        },
        {
          "clearsInactive": true,
          "max": 25000000000000000000n,
          "min": 5000000000000000000n,
        },
        {
          "clearsInactive": true,
          "max": 20098039215686274509n,
          "min": 5000000000000000000n,
        },
        {
          "clearsInactive": true,
          "max": 15000000000000000000n,
          "min": 5000000000000000000n,
        },
        {
          "clearsInactive": false,
          "max": 0n,
          "min": 0n,
        },
        {
          "clearsInactive": true,
          "max": 3098039215686274509n,
          "min": 3000000000000000000n,
        },
        {
          "clearsInactive": false,
          "max": 0n,
          "min": 0n,
        },
        {
          "clearsInactive": true,
          "max": 5000000000000000000n,
          "min": 5000000000000000000n,
        },
        {
          "clearsInactive": false,
          "max": 0n,
          "min": 0n,
        },
        {
          "clearsInactive": false,
          "max": 0n,
          "min": 0n,
        },
        {
          "clearsInactive": true,
          "max": 470334591743119266056n,
          "min": 10000000000000000001n,
        },
      ]
    `);
  });
});
