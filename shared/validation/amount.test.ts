import { parseEther } from 'viem';

import { generalErrorTexts } from 'shared/error-texts';

import {
  amountSchema,
  atMost,
  ethWithGas,
  requiredAmount,
  tokenWithEthGas,
  validAmount,
  withinBalance,
} from './amount';
import { isBalanceError, parseOrThrow, REQUIRED_ERROR } from './parse';
import { ValidationError } from './validation-error';

import type { z } from 'zod';

// asserts which check fires, through errorTexts: the wording can change
const general = generalErrorTexts.form;

const firstMessage = (
  schema: {
    safeParse: (value: unknown) => {
      success: boolean;
      error?: { issues: { message: string }[] };
    };
  },
  value: unknown,
) => {
  const result = schema.safeParse(value);
  return result.success ? null : result.error?.issues[0]?.message;
};

const ONE = parseEther('1');
const GAS = parseEther('0.1');

// what a resolver reports: parseOrThrow's ValidationError message
const reportedMessage = (schema: z.ZodType, value: unknown) => {
  try {
    parseOrThrow(schema, value);
    return null;
  } catch (error) {
    return (error as Error).message;
  }
};

describe('requiredAmount', () => {
  it('no amount (empty or 0) is required', () => {
    expect(reportedMessage(requiredAmount(), null)).toBe(
      general.amountRequired(),
    );
    expect(reportedMessage(requiredAmount(), 0n)).toBe(
      general.amountRequired(),
    );
  });

  it('passes an amount through as a bigint', () => {
    expect(requiredAmount().parse(ONE)).toBe(ONE);
  });
});

describe('amount checks', () => {
  it('validAmount: a non-positive amount is invalid', () => {
    expect(firstMessage(amountSchema(validAmount('ETH')), -1n)).toBe(
      general.amountInvalid('ETH'),
    );
    expect(firstMessage(amountSchema(validAmount('ETH')), ONE)).toBeNull();
  });

  it('atMost: the given message', () => {
    expect(firstMessage(amountSchema(atMost(ONE, 'too much')), 2n * ONE)).toBe(
      'too much',
    );
  });

  describe('ethWithGas', () => {
    const gas = { etherBalance: ONE, gasCost: GAS };

    it('balance first', () => {
      expect(
        firstMessage(
          amountSchema(ethWithGas({ ...gas, isSmartAccount: false })),
          2n * ONE,
        ),
      ).toBe(general.insufficientBalance(ONE, 'ETH'));
    });

    it('leaves the gas cost', () => {
      expect(
        firstMessage(
          amountSchema(ethWithGas({ ...gas, isSmartAccount: false })),
          ONE,
        ),
      ).toBe(general.gasReserve(ONE - GAS));
    });

    it('cannot cover gas at all', () => {
      expect(
        firstMessage(
          amountSchema(
            ethWithGas({
              etherBalance: parseEther('0.05'),
              gasCost: GAS,
              isSmartAccount: false,
            }),
          ),
          1n,
        ),
      ).toBe(general.insufficientGas(GAS));
    });

    it('a smart account keeps no gas reserve', () => {
      expect(
        firstMessage(
          amountSchema(ethWithGas({ ...gas, isSmartAccount: true })),
          ONE,
        ),
      ).toBeNull();
    });
  });

  describe('tokenWithEthGas', () => {
    const args = {
      symbol: 'WETH',
      balance: ONE,
      etherBalance: parseEther('0.01'),
      gasCost: GAS,
      isSmartAccount: false,
    };

    it('token balance first', () => {
      expect(firstMessage(amountSchema(tokenWithEthGas(args)), 2n * ONE)).toBe(
        general.insufficientBalance(ONE, 'WETH'),
      );
    });

    it('ETH must cover the gas', () => {
      expect(firstMessage(amountSchema(tokenWithEthGas(args)), ONE)).toBe(
        general.insufficientGas(GAS),
      );
    });
  });
});

// what a resolver puts on the field: parseOrThrow's ValidationError
const reportedError = (schema: z.ZodType, value: unknown) => {
  try {
    parseOrThrow(schema, value);
    return undefined;
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    const { message, type, payload } = error;
    return { message, type, payload };
  }
};

describe('balance errors', () => {
  it('withinBalance: over the balance is a balance error', () => {
    expect(
      reportedError(amountSchema(withinBalance(ONE, 'ETH')), ONE),
    ).toBeUndefined();
    const over = reportedError(
      amountSchema(withinBalance(ONE, 'ETH')),
      2n * ONE,
    );
    expect(over?.message).toBe(general.insufficientBalance(ONE, 'ETH'));
    expect(isBalanceError(over)).toBe(true);
  });

  it('the balance checks of a spend are balance errors', () => {
    const gas = { etherBalance: ONE, gasCost: GAS, isSmartAccount: false };

    expect(
      isBalanceError(reportedError(amountSchema(ethWithGas(gas)), 2n * ONE)),
    ).toBe(true);
    expect(
      isBalanceError(
        reportedError(
          amountSchema(
            tokenWithEthGas({ ...gas, symbol: 'WETH', balance: ONE }),
          ),
          2n * ONE,
        ),
      ),
    ).toBe(true);
  });

  it('the gas reserve and other limits are not balance errors', () => {
    const gas = { etherBalance: ONE, gasCost: GAS, isSmartAccount: false };
    const reserve = reportedError(amountSchema(ethWithGas(gas)), ONE);

    expect(reserve?.message).toBe(general.gasReserve(ONE - GAS));
    expect(isBalanceError(reserve)).toBe(false);
    expect(
      isBalanceError(reportedError(amountSchema(atMost(ONE, 'cap')), 2n * ONE)),
    ).toBe(false);
  });

  it('a missing amount keeps its own type and is no balance error', () => {
    const error = reportedError(requiredAmount(), null);

    expect(error?.type).toBe(REQUIRED_ERROR);
    expect(isBalanceError(error)).toBe(false);
  });
});
