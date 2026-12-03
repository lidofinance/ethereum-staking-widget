import { parseEther } from 'viem';

import { LIMIT_LEVEL } from 'types';

import { errorTexts } from '../error-texts';
import { amountSchema } from '../validation';

import { getLimitLevel, withinStakeLimit } from './stake-limit';

// asserts which check fires, through errorTexts: the wording can change
const stake = errorTexts.stake.form;

const ONE = parseEther('1');

const firstMessage = (
  schema: ReturnType<typeof amountSchema>,
  value: bigint,
) => {
  const result = schema.safeParse(value);
  return result.success ? null : result.error.issues[0]?.message;
};

describe('withinStakeLimit', () => {
  it('reports the limit reached first, then the limit', () => {
    expect(
      firstMessage(
        amountSchema(
          withinStakeLimit(
            { level: LIMIT_LEVEL.REACHED, currentStakeLimit: 0n },
            'ETH',
          ),
        ),
        ONE,
      ),
    ).toBe(stake.stakeLimitReached());
    expect(
      firstMessage(
        amountSchema(
          withinStakeLimit(
            { level: LIMIT_LEVEL.SAFE, currentStakeLimit: ONE },
            'WETH',
          ),
        ),
        2n * ONE,
      ),
    ).toBe(stake.stakeLimitExceeded(ONE, 'WETH'));
  });

  it('lets the current limit itself through', () => {
    const schema = amountSchema(
      withinStakeLimit(
        { level: LIMIT_LEVEL.SAFE, currentStakeLimit: ONE },
        'ETH',
      ),
    );
    expect(firstMessage(schema, ONE)).toBeNull();
    expect(firstMessage(schema, ONE + 1n)).toBe(
      stake.stakeLimitExceeded(ONE, 'ETH'),
    );
  });
});

describe('getLimitLevel', () => {
  it('is reached at zero, warns at a quarter or less, else safe', () => {
    expect(getLimitLevel(100n, 0n)).toBe(LIMIT_LEVEL.REACHED);
    expect(getLimitLevel(100n, 25n)).toBe(LIMIT_LEVEL.WARN);
    expect(getLimitLevel(100n, 26n)).toBe(LIMIT_LEVEL.SAFE);
    expect(getLimitLevel(100n, 100n)).toBe(LIMIT_LEVEL.SAFE);
  });
});
